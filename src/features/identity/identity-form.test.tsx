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

it("valida cada paso y conserva los datos editables hasta enviar el contrato vigente", async () => {
  const user = userEvent.setup();
  vi.mocked(sessionAction).mockResolvedValue({ usuarioId: "fixture", estado: "ACTIVA" });
  render(<RegistrationForm />);

  await user.click(screen.getByRole("button", { name: "Continuar" }));
  expect(await screen.findByText("Escribe tu nombre.")).toBeVisible();
  expect(screen.getByLabelText("Nombre")).toHaveFocus();
  expect(screen.queryByLabelText("Contraseña")).toBeNull();
  await user.type(screen.getByLabelText("Nombre"), "Ana");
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
    nombre: "Ana María", correo: "ana@example.test", contrasena: "SinNumeros1",
  });
  expect(screen.queryByLabelText("Contraseña")).toBeNull();
});

it("vuelve a la sección del campo rechazado por la API", async () => {
  const user = userEvent.setup();
  vi.mocked(sessionAction).mockRejectedValue(new SessionActionError(400, {
    status: 400, codigo: "SOLICITUD_INVALIDA", traceId: "fixture",
    title: "Revisa los datos", errors: { Nombre: ["Revisa tu nombre."] },
  }, null));
  render(<RegistrationForm />);
  await user.type(screen.getByLabelText("Nombre"), "Ana");
  await user.click(screen.getByRole("button", { name: "Continuar" }));
  await user.type(screen.getByLabelText("Correo electrónico"), "ana@example.test");
  await user.type(screen.getByLabelText("Contraseña"), "Fixture123");
  await user.click(screen.getByRole("button", { name: "Registrarme" }));
  expect(await screen.findByText("Revisa tu nombre.")).toBeVisible();
  expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
});
