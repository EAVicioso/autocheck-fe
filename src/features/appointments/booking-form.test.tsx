import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { Bloque } from "@/shared/api/contract.generated";
import { useAvailabilityUpdates } from "@/features/availability/use-availability-updates";
import { CitizenRequestError, citizenRequest } from "@/features/payments/client";
import { newDraft, readDraft, storeDraft } from "@/features/payments/draft";
import { BookingForm } from "./booking-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/features/availability/use-availability-updates", () => ({ useAvailabilityUpdates: vi.fn() }));
vi.mock("@/features/payments/client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/payments/client")>(),
  citizenRequest: vi.fn(),
}));

const id = "10000000-0000-4000-8000-000000000001";
const centerSnapshot = {
  centro: { id, nombre: "Centro uno", direccion: "Santo Domingo", activo: true },
  rampas: [{ id, centroId: id, nombre: "Rampa de servicio", activa: true }],
  horarios: [],
};
const block: Bloque = { rampaId: id, inicioUtc: "2026-11-29T03:30:00Z", estado: "LIBRE", expiraUtc: null };
const request = vi.mocked(citizenRequest);
const snapshot = (bloques: Bloque[]) => act(() => vi.mocked(useAvailabilityUpdates).mock.lastCall?.[0]
  .onSnapshot({ zonaHoraria: "America/Santo_Domingo", bloques }));

beforeEach(() => {
  sessionStorage.clear();
  request.mockReset();
  request.mockResolvedValue(centerSnapshot);
});

it("invalida la revisión si el bloque se ocupa y descarta la selección al cambiar de centro", async () => {
  const user = userEvent.setup();
  render(<BookingForm actor="test" vehicles={[{ id: "vehicle", matricula: "A-123" }]}
    centers={[{ id: "center", nombre: "Centro uno" }, { id: "other", nombre: "Centro dos" }]}
    initialVehicle="vehicle" today="2026-11-29" emptyVehicles={null} />);
  await user.selectOptions(await screen.findByLabelText("Centro"), "center");
  snapshot([block]);
  await user.click(await screen.findByRole("radio", { name: /28 nov\.? 2026.*Rampa de servicio.*Libre/ }));
  await user.click(screen.getByRole("button", { name: "Revisar reserva" }));
  expect(screen.getByRole("button", { name: "Iniciar pago simulado" })).toBeEnabled();

  snapshot([{ ...block, estado: "CONFIRMADO" }]);
  expect(screen.getByText("El horario seleccionado dejó de estar disponible.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Revisar reserva" })).toBeDisabled();

  await user.selectOptions(screen.getByLabelText("Centro"), "other");
  expect(screen.getByText("Consultando disponibilidad…")).toBeVisible();
  expect(vi.mocked(useAvailabilityUpdates).mock.lastCall?.[0].centroId).toBe("other");
  snapshot([block]);
  expect(await screen.findByRole("radio", { name: /Libre/ })).not.toBeChecked();
});

it("solo inicia el pago en la confirmación y vuelve a seleccionar ante un 409", async () => {
  const user = userEvent.setup();
  request.mockResolvedValueOnce(centerSnapshot);
  request.mockRejectedValueOnce(new CitizenRequestError(409, {
    status: 409, codigo: "BLOQUE_NO_DISPONIBLE", traceId: "test",
  }, null));
  render(<BookingForm actor={id} vehicles={[{ id, matricula: "A-123" }]}
    centers={[{ id, nombre: "Centro uno" }]}
    initialVehicle={id} previousInspection={id} today="2026-11-28" emptyVehicles={null} />);
  await user.selectOptions(await screen.findByLabelText("Centro"), id);
  snapshot([block]);
  await user.click(await screen.findByRole("radio", { name: /Libre/ }));
  await user.click(screen.getByRole("button", { name: "Revisar reserva" }));
  expect(request.mock.calls.map(([command]) => command.action)).toEqual(["center"]);
  await user.click(screen.getByRole("button", { name: "Iniciar pago simulado" }));
  expect(await screen.findByText("Ese horario ya no está libre. Selecciona otro.")).toBeVisible();
  expect(request.mock.calls.find(([command]) => command.action === "start")?.[0]).toMatchObject({
    body: { vehiculoId: id, centroId: id, rampaId: id, inicioUtc: block.inicioUtc, inspeccionAnteriorId: id },
  });
  expect(readDraft(id)).toBeUndefined();
});

it("libera la selección cuando el backend ya no encuentra el intento restaurado", async () => {
  const user = userEvent.setup();
  const draft = newDraft({ vehiculoId: id, centroId: id, rampaId: id, inicioUtc: block.inicioUtc });
  storeDraft(id, { ...draft, intentoId: id });
  request.mockRejectedValueOnce(new CitizenRequestError(404, null, null));
  render(<BookingForm actor={id} vehicles={[{ id, matricula: "A-123" }]}
    centers={[{ id, nombre: "Centro uno" }]}
    today="2026-11-28" emptyVehicles={null} />);
  await user.click(await screen.findByRole("button", { name: "Consultar pago" }));
  expect(await screen.findByText("El intento ya no está disponible. Selecciona un horario.")).toBeVisible();
  expect(screen.getByLabelText("Vehículo")).toBeEnabled();
  expect(request).toHaveBeenCalledExactlyOnceWith({ action: "payment", id });
  expect(readDraft(id)).toBeUndefined();
});

it("conserva la revisión si no se puede guardar la clave antes de iniciar", async () => {
  const user = userEvent.setup();
  render(<BookingForm actor={id} vehicles={[{ id, matricula: "A-123" }]} centers={[{ id, nombre: "Centro uno" }]}
    initialVehicle={id} today="2026-11-28" emptyVehicles={null} />);
  await user.selectOptions(await screen.findByLabelText("Centro"), id);
  snapshot([block]);
  await user.click(await screen.findByRole("radio", { name: /Libre/ }));
  await user.click(screen.getByRole("button", { name: "Revisar reserva" }));
  const storage = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("Storage unavailable", "QuotaExceededError");
  });
  try {
    await user.click(screen.getByRole("button", { name: "Iniciar pago simulado" }));
    expect(await screen.findByText(/No se pudo guardar la reserva en esta pestaña/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Iniciar pago simulado" })).toBeEnabled();
    expect(request.mock.calls.map(([command]) => command.action)).toEqual(["center"]);
  } finally {
    storage.mockRestore();
  }
});

it("no consulta el último día que el backend rechaza", async () => {
  const user = userEvent.setup();
  const watch = vi.mocked(useAvailabilityUpdates);
  watch.mockClear();
  render(<BookingForm actor={id} vehicles={[{ id, matricula: "A-123" }]} centers={[{ id, nombre: "Centro uno" }]}
    initialVehicle={id} today="2026-11-28" emptyVehicles={null} />);
  await user.selectOptions(await screen.findByLabelText("Centro"), id);
  fireEvent.change(screen.getByLabelText("Fecha de la cita"), { target: { value: "9999-12-31" } });
  expect(screen.getByText("Selecciona una fecha válida para consultar disponibilidad.")).toBeVisible();
  expect(watch.mock.calls.some(([query]) => query.fecha === "9999-12-31")).toBe(false);
});
