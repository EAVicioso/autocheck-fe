import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import type { Vehiculo } from "@/shared/api/contract.generated";
import { VehicleValidation } from "./vehicle-validation";

const vehicle: Vehiculo = {
  id: "00000000-0000-4000-8000-000000000001",
  matricula: "ABC-123",
  vin: "1HGCM82633A004352",
  anio: 2021,
  modeloId: "00000000-0000-4000-8000-000000000002",
  colorId: "00000000-0000-4000-8000-000000000003",
  version: 1,
  archivadoUtc: null,
};

it("requiere una confirmación táctil antes de continuar", async () => {
  const user = userEvent.setup();
  render(<VehicleValidation vehicle={vehicle} />);
  const continueButton = screen.getByRole("button", { name: "Continuar al registro" });
  expect(continueButton).toBeDisabled();
  await user.click(screen.getByRole("checkbox"));
  expect(continueButton).toBeEnabled();
  await user.click(continueButton);
  expect(screen.getByText("Vehículo validado para esta sesión de inspección.")).toBeVisible();
});
