// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { citizenPost } from "./route";

const { backendSession, profile, api, request, commit } = vi.hoisted(() => ({
  backendSession: vi.fn(),
  profile: vi.fn(),
  api: vi.fn(),
  request: vi.fn(),
  commit: vi.fn((response: Response) => response),
}));
vi.mock("@/features/identity/session-server", () => ({ backendSession, RefreshRejected: class extends Error {} }));

const origin = "https://autocheck.example.test";
const id = "10000000-0000-4000-8000-000000000001";
const start = {
  action: "start", key: id,
  body: { vehiculoId: id, centroId: id, rampaId: id, inicioUtc: "2026-11-29T16:00:00Z" },
};

function command(body: unknown, headers: HeadersInit = { Origin: origin, "Content-Type": "application/json" }) {
  return new NextRequest(origin + "/api/ciudadano", { method: "POST", headers, body: JSON.stringify(body) });
}

beforeEach(() => {
  vi.resetAllMocks();
  backendSession.mockReturnValue({ profile, api, commit });
  api.mockReturnValue({ request });
  commit.mockImplementation((response) => response);
  profile.mockResolvedValue({ state: "active", perfil: { rol: "Ciudadano" } });
});

it.each([
  { "Content-Type": "application/json" },
  { Origin: "https://other.example.test", "Content-Type": "application/json" },
  { Origin: origin, Referer: "https://other.example.test/citas", "Content-Type": "application/json" },
] as HeadersInit[])("rechaza encabezados ajenos o sin Origin antes de acceder a la sesión", async (headers) => {
  expect((await citizenPost(command(start, headers))).status).toBe(403);
  expect(backendSession).not.toHaveBeenCalled();
});

it("rechaza contenido fuera del allowlist o sin JSON", async () => {
  expect((await citizenPost(command({ action: "webhook", id }))).status).toBe(400);
  expect((await citizenPost(command(start, { Origin: origin, "Content-Type": "text/plain" }))).status).toBe(415);
  expect(backendSession).not.toHaveBeenCalled();
});

it.each([
  [{ state: "anonymous" }, 401],
  [{ state: "active", perfil: { rol: "Inspector" } }, 403],
  [{ state: "active", perfil: { rol: "Administrador" } }, 403],
] as const)("limita el proxy a la sesión Ciudadano", async (actor, status) => {
  profile.mockResolvedValueOnce(actor);
  expect((await citizenPost(command(start))).status).toBe(status);
  expect(api).not.toHaveBeenCalled();
});

it("transmite el cuerpo, la clave y el conflicto del backend sin cachear", async () => {
  const problem = { status: 409, codigo: "BLOQUE_NO_DISPONIBLE", traceId: "test" };
  request.mockResolvedValueOnce({ ok: false, status: 409, error: problem });
  const response = await citizenPost(command(start, {
    Origin: origin, Referer: origin + "/ciudadano/citas/nueva", "Content-Type": "application/json",
  }));
  expect(request).toHaveBeenCalledWith("POST /api/pagos/intentos", {
    body: start.body, headers: { "Idempotency-Key": id },
  }, { signal: expect.any(AbortSignal) });
  expect(response.status).toBe(409);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual(problem);
});

it("consulta las rampas del centro mediante la operación explícita", async () => {
  const body = { centro: { id }, rampas: [], horarios: [] };
  request.mockResolvedValueOnce({ ok: true, status: 200, body });
  expect(await (await citizenPost(command({ action: "center", id }))).json()).toEqual(body);
  expect(request).toHaveBeenCalledWith("GET /api/centros/{id}", { params: { id } }, { signal: expect.any(AbortSignal) });
});
