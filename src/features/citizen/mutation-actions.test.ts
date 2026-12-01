import { beforeEach, expect, it, vi } from "vitest";
import { RequestFailure } from "@/shared/api/deadline";
import { archiveVehicle, saveVehicle } from "@/features/vehicles/actions";
import { citizenContext } from "./server";
import { unconfirmedChange } from "./forms";
import { saveProfile } from "./profile-action";

const { redirect, request } = vi.hoisted(() => ({
  redirect: vi.fn<(path: string) => never>(() => { throw new Error("NEXT_REDIRECT"); }),
  request: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/citizen/server", () => ({ citizenContext: vi.fn() }));

const id = "10000000-0000-4000-8000-000000000001";
const values = { matricula: "A-123", vin: "12345678912345678", anio: "2020", modeloId: id, colorId: id };
const context = vi.mocked(citizenContext);

beforeEach(() => {
  vi.clearAllMocks();
});

it.each([
  ["perfil", () => saveProfile(1, { nombre: "Ana", celular: "" })],
  ["vehículo", () => saveVehicle(null, false, values)],
  ["archivo", () => archiveVehicle({ id, version: 1 })],
] as const)("devuelve feedback si falla el contexto de %s", async (_operation, action) => {
  context.mockRejectedValueOnce(new RequestFailure("network"));
  await expect(action()).resolves.toMatchObject({ kind: "error", message: unconfirmedChange });
  expect(request).not.toHaveBeenCalled();
});

it("conserva el redirect de la sesión y no invoca la mutación", async () => {
  const navigation = new Error("NEXT_REDIRECT");
  context.mockRejectedValueOnce(navigation);
  await expect(saveProfile(1, { nombre: "Ana", celular: "" })).rejects.toBe(navigation);
  expect(request).not.toHaveBeenCalled();
});

it.each([
  [false, "/ciudadano/vehiculos/" + id],
  [true, "/ciudadano/citas/nueva?vehiculo=" + id],
])("redirige el alta según el origen de la reserva (%s)", async (booking, destination) => {
  context.mockResolvedValueOnce({ api: { request } } as unknown as Awaited<ReturnType<typeof citizenContext>>);
  request.mockResolvedValueOnce({ ok: true, body: { id } });
  await expect(saveVehicle(null, booking, values)).rejects.toThrow("NEXT_REDIRECT");
  expect(request).toHaveBeenCalledWith("POST /api/vehiculos", { body: { ...values, anio: 2020 } });
  expect(redirect).toHaveBeenCalledWith(destination);
});
