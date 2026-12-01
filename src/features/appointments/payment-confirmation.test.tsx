import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { citizenRequest } from "@/features/payments/client";
import { PaymentConfirmation } from "./payment-confirmation";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/payments/client", async (original) => ({
  ...await original<typeof import("@/features/payments/client")>(),
  citizenRequest: vi.fn(),
}));

const id = "10000000-0000-4000-8000-000000000001";
const selection = { vehiculoId: id, centroId: id, rampaId: id, inicioUtc: "2026-11-30T14:00:00Z" };

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.resetAllMocks();
});

it("conserva la clave y el escenario después de perder la respuesta y recargar el resumen", async () => {
  const request = vi.mocked(citizenRequest);
  request.mockRejectedValueOnce(new Error("red")).mockResolvedValueOnce({
    intentoId: id, retencionId: id, estado: "RETENIDO", expiraUtc: "2026-11-30T14:05:00Z", monto: 750, moneda: "DOP",
  });
  const user = userEvent.setup();
  const screenUnderTest = render(<PaymentConfirmation actor={id} selection={selection} />);
  const scenario = await screen.findByRole("combobox", { name: "Escenario de prueba" });
  await user.selectOptions(scenario, "RECHAZADO");
  expect(request).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Simular pago" }));
  await screen.findByText("No se pudo confirmar el inicio. Reintenta el mismo envío.");

  screenUnderTest.unmount();
  render(<PaymentConfirmation actor={id} selection={selection} />);
  await user.click(await screen.findByRole("button", { name: "Reintentar el mismo envío" }));
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toEqual(request.mock.calls[0][0]);
  expect(request.mock.calls[0][0]).toMatchObject({
    action: "start", key: expect.any(String), body: { ...selection, escenario: "RECHAZADO" },
  });
  expect(push).toHaveBeenCalledWith("/ciudadano/pagos/" + id);
});
