import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { citizenRequest } from "@/features/payments/client";
import type { Cita } from "@/shared/api/contract.generated";
import { CancelAppointment } from "./cancel";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/components/ui/dialog", () => ({
  Modal: ({ open, children }: { open: boolean; children: ReactNode }) => open ? <div role="dialog">{children}</div> : null,
}));
vi.mock("@/features/payments/client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/payments/client")>(),
  citizenRequest: vi.fn(),
}));

const id = "10000000-0000-4000-8000-000000000001";
const inicioUtc = "2026-11-29T03:30:00Z";
const start = Date.parse(inicioUtc);
const appointment: Cita = {
  id, inicioUtc, vehiculoId: id, centroId: id, rampaId: id,
  inspectorId: null, inspeccionAnteriorId: null, estado: "CONFIRMADA",
};
const request = vi.mocked(citizenRequest);

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.resetAllMocks();
  vi.useRealTimers();
});

function openDialog() {
  render(<CancelAppointment id={id} inicioUtc={inicioUtc} reschedule="/ciudadano/citas/nueva" />);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
  fireEvent.change(screen.getByLabelText("Motivo de cancelación"), { target: { value: "Otro horario" } });
}

it("deshabilita la cancelación abierta al alcanzar exactamente el inicio", async () => {
  vi.useFakeTimers({ now: start - 10 });
  openDialog();
  const confirm = screen.getByRole("button", { name: "Confirmar cancelación" });
  await act(() => vi.advanceTimersByTimeAsync(9));
  expect(confirm).toBeEnabled();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(confirm).toBeDisabled();
  fireEvent.submit(confirm.closest("form")!);
  expect(screen.getByText("La cita llegó a su hora de inicio.")).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});

it("consulta primero y conserva la misma clave y motivo incluso tras recargar", async () => {
  vi.useFakeTimers({ now: start - 30_000 });
  request.mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce(appointment)
    .mockResolvedValueOnce({ citaId: id, estado: "CANCELADA", reversionId: id });
  openDialog();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar cancelación" }));
  await act(async () => {});
  cleanup();
  render(<CancelAppointment id={id} inicioUtc={inicioUtc} reschedule="/ciudadano/citas/nueva" />);
  await act(() => vi.advanceTimersByTimeAsync(1));
  fireEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
  expect(screen.getByLabelText("Motivo de cancelación")).toHaveValue("Otro horario");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar cancelación" }));
  await act(async () => {});
  expect(request.mock.calls.map(([command]) => command.action)).toEqual(["cancel", "appointment", "cancel"]);
  expect(request.mock.calls[2][0]).toEqual(request.mock.calls[0][0]);
  expect(refresh).toHaveBeenCalledOnce();
});
