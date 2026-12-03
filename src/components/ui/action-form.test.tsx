import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ActionForm } from "./action-form";

it("preserva los campos después de un rechazo de la operación", async () => {
  const action = vi.fn(async () => ({ message: "Dato no disponible" }));
  render(<ActionForm action={action} submit="Guardar"><label>Nombre<input name="nombre" /></label></ActionForm>);
  const user = userEvent.setup();
  const field = screen.getByRole("textbox", { name: "Nombre" });
  await user.type(field, "Santo Domingo");
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Dato no disponible");
  expect(field).toHaveValue("Santo Domingo");
  expect(action.mock.calls).toHaveLength(1);
});
