import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestCertificate } from "./actions";

const { request, redirect } = vi.hoisted(() => ({
  request: vi.fn(), redirect: vi.fn((url: string) => { throw new Error(url); }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/features/identity/guards", () => ({ requireRole: async () => ({ rol: "Ciudadano" }) }));
vi.mock("@/features/inspections/backend", () => ({
  portalRequest: request, portalError: () => "No se pudo completar la solicitud.",
}));

const id = "fb63d19e-ffa4-4651-b0d5-db433868b269";

describe("solicitud de certificado", () => {
  beforeEach(() => request.mockReset());

  it.each([
    { estado: "CERRADA", resultado: "Rechazado" },
    { estado: "ABIERTA", resultado: null },
  ])("bloquea la emisión para $estado / $resultado", async (body) => {
    request.mockResolvedValue({ ok: true, body });
    await expect(requestCertificate(id)).resolves.toEqual({
      message: "El certificado solo está disponible para inspecciones cerradas y aprobadas.",
    });
    expect(request).toHaveBeenCalledExactlyOnceWith("GET /api/inspecciones/{id}", { params: { id } });
  });

  it("preserva la clave al reintentar una solicitud con resultado incierto", async () => {
    const approved = { ok: true, body: { estado: "CERRADA", resultado: "Aprobado" } };
    request.mockResolvedValueOnce(approved).mockResolvedValueOnce(null)
      .mockResolvedValueOnce(approved).mockResolvedValueOnce({ ok: true, body: { id, estado: "PENDIENTE" } });
    await expect(requestCertificate(id)).resolves.toEqual({ message: "No se pudo completar la solicitud." });
    await expect(requestCertificate(id)).rejects.toThrow("/ciudadano/certificados/" + id);
    const mutations = request.mock.calls.filter(([operation]) => operation === "POST /api/inspecciones/{id}/certificado");
    expect(mutations).toHaveLength(2);
    expect(mutations[0]).toEqual(mutations[1]);
    expect(mutations[0][1]).toEqual({ params: { id }, headers: { "Idempotency-Key": "certificate:" + id } });
  });
});
