import { describe, expect, it } from "vitest";
import { certificateLink, invalidPublicVerificationInput } from "./public-verification-input";

describe("verificación pública de certificados", () => {
  it("mantiene el QR en la ruta local sin redirigir al origen pegado", () => {
    const id = "10000000-0000-4000-8000-000000000001";
    const hash = "a".repeat(64);
    expect(certificateLink("https://api.example.test/api/certificados/" + id + "/verificacion?hash=" + hash))
      .toBe("/verificar/" + id + "?hash=" + hash);
    expect(certificateLink("https://api.example.test/verificar/" + id + "?hash=invalido")).toBeNull();
  });
  it("no consulta el backend con un id inválido y no expone datos", async () => {
    expect(invalidPublicVerificationInput("not-an-id", "a".repeat(64))).toBe("missing");
  });

  it("clasifica un hash que no cumple el formato público como integridad inválida", async () => {
    expect(invalidPublicVerificationInput("00000000-0000-4000-8000-000000000001", "ABC")).toBe("integrity");
  });
});
