import { expect, it } from "vitest";
import { viewProfile } from "./profile";

const activeProfile = {
  id: "11000000-0000-4000-8000-000000000001",
  rol: "Ciudadano",
  permisos: [],
  centroId: null,
  activo: true,
} as const;

it("accepts an active profile from the API with or without the archive field", () => {
  const profile = { ...activeProfile, permisos: [] };
  const expected = { id: profile.id, rol: profile.rol, permisos: [], centroId: null };
  expect(viewProfile(profile)).toEqual(expected);
  expect(viewProfile({ ...profile, archivadoUtc: null })).toEqual(expected);
});

it("rejects inactive or archived API profiles", () => {
  const profile = { ...activeProfile, permisos: [] };
  expect(viewProfile({ ...profile, activo: false })).toBeNull();
  expect(viewProfile({ ...profile, archivadoUtc: "2026-11-29T00:00:00Z" })).toBeNull();
});
