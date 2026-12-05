import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { sessionAction, SessionActionError } from "./bff-client";
import { RegistrationForm } from "./identity-form";

vi.mock("./bff-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("./bff-client")>(),
  sessionAction: vi.fn(),
}));

beforeEach(() => { vi.mocked(sessionAction).mockReset(); });

const cedula = "900-1234567-8";

it("valida cada paso y conserva los datos editables hasta enviar el contrato vigente", async () => {
  const user = userEvent.setup();
  vi.mocked(sessionAction).mockResolvedValue({ usuarioId: "fixture", estado: "ACTIVA" });
  render(<RegistrationForm />);

  await user.click(screen.getByRole("button", { name: "Continuar" }));
  expect(await screen.findByText("Escribe tu nombre.")).toBeVisible();
  expect(screen.getByLabelText("Nombre")).toHaveFocus();
  expect(screen.queryByLabelText("Contraseña")).toBeNull();
  await user.type(screen.getByLabelText("Nombre"), "Ana");
  await user.type(screen.getByLabelText("Cédula"), cedula.replaceAll("-", ""));
  await user.click(screen.getByRole("button", { name: "Continuar" }));
  expect(screen.getByRole("heading", { name: "Datos de acceso" })).toHaveFocus();
  await user.type(screen.getByLabelText("Correo electrónico"), "correo-invalido");
  await user.type(screen.getByLabelText("Contraseña"), "SinNumeros");
  await user.click(screen.getByRole("button", { name: "Registrarme" }));
  expect(await screen.findByText("Escribe un correo válido.")).toBeVisible();
  expect(screen.getByText("Incluye al menos un número.")).toBeVisible();
  expect(sessionAction).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Atrás" }));
  expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
  expect(screen.getByLabelText("Cédula")).toHaveValue(cedula);
  await user.type(screen.getByLabelText("Nombre"), " María");
  await user.click(screen.getByRole("button", { name: "Continuar" }));
  expect(screen.getByLabelText("Correo electrónico")).toHaveValue("correo-invalido");
  expect(screen.getByLabelText("Contraseña")).toHaveValue("SinNumeros");
  await user.clear(screen.getByLabelText("Correo electrónico"));
  await user.type(screen.getByLabelText("Correo electrónico"), "ana@example.test");
  await user.type(screen.getByLabelText("Contraseña"), "1");
  await user.click(screen.getByRole("button", { name: "Registrarme" }));
  expect(await screen.findByText("Cuenta activa. Ya puedes iniciar sesión.")).toBeVisible();
  expect(sessionAction).toHaveBeenCalledExactlyOnceWith("registro", {
    nombre: "Ana María", cedula, correo: "ana@example.test", contrasena: "SinNumeros1",
  });
  expect(screen.queryByLabelText("Contraseña")).toBeNull();
});

it("vuelve a la sección del campo rechazado por la API", async () => {
  const user = userEvent.setup();
  vi.mocked(sessionAction).mockRejectedValue(new SessionActionError(409, {
    status: 409, codigo: "CEDULA_EXISTENTE", traceId: "fixture",
    title: "Cédula duplicada", errors: { cedula: ["La cédula ya está registrada."] },
  }, null));
  render(<RegistrationForm />);
  await user.type(screen.getByLabelText("Nombre"), "Ana");
  await user.type(screen.getByLabelText("Cédula"), cedula.replaceAll("-", ""));
  await user.click(screen.getByRole("button", { name: "Continuar" }));
  await user.type(screen.getByLabelText("Correo electrónico"), "ana@example.test");
  await user.type(screen.getByLabelText("Contraseña"), "Fixture123");
  await user.click(screen.getByRole("button", { name: "Registrarme" }));
  expect(await screen.findByText("La cédula ya está registrada.")).toBeVisible();
  expect(screen.getByLabelText("Cédula")).toHaveFocus();
  expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
  expect(screen.getByLabelText("Cédula")).toHaveValue(cedula);
});

it("formatea al pegar y conserva el cursor al editar y borrar guiones", async () => {
  const user = userEvent.setup();
  render(<RegistrationForm />);
  const input = screen.getByLabelText<HTMLInputElement>("Cédula");
  await user.click(input);
  await user.paste("900 1234567-8");
  expect(input).toHaveValue(cedula);
  input.setSelectionRange(4, 4);
  await user.keyboard("{Backspace}");
  expect(input).toHaveValue("901-2345678");
  expect(input.selectionStart).toBe(2);
  await user.keyboard("0");
  expect(input).toHaveValue(cedula);
  input.setSelectionRange(3, 3);
  await user.keyboard("{Delete}");
  expect(input).toHaveValue("900-2345678");
  expect(input.selectionStart).toBe(3);
});
