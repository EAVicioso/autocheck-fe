import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyCertificate } from "./public-verification";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/server", () => ({ autoCheckApi: () => ({ request }) }));

const id = "fb63d19e-ffa4-4651-b0d5-db433868b269";
const hash = "a".repeat(64);

describe("verificación pública", () => {
  beforeEach(() => request.mockReset());

  it("devuelve solo los cuatro campos públicos autorizados", async () => {
    const data = { certificadoId: id, emisionUtc: "2026-11-25T21:00:00Z", centro: "Centro ITV", resultado: "Aprobado" };
    request.mockResolvedValue({ ok: true, status: 200, body: { ...data, titular: "Dato privado", hashManifiesto: hash } });
    await expect(verifyCertificate(id, hash)).resolves.toEqual({ state: "verified", ...data });
    expect(request).toHaveBeenCalledWith("GET /api/certificados/{id}/verificacion", { params: { id }, query: { hash } });
  });

  it.each([
    [400, "integrity"], [404, "missing"], [409, "integrity"], [503, "unavailable"],
  ] as const)("traduce HTTP %s al estado %s", async (status, state) => {
    request.mockResolvedValue({ ok: false, status });
    await expect(verifyCertificate(id, hash)).resolves.toEqual({ state });
  });

  it("rechaza identificadores mal formados antes de consultar el backend", async () => {
    await expect(verifyCertificate("id-inválido", hash)).resolves.toEqual({ state: "missing" });
    expect(request).not.toHaveBeenCalled();
  });
});
