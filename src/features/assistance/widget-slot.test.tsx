import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { SessionProvider, useSession } from "@/features/identity/session-context";
import { AssistanceLauncher } from "./widget-slot";

afterEach(() => vi.unstubAllGlobals());

it("reserva el lanzador a la sesión activa", () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
  render(<SessionProvider><AssistanceLauncher /></SessionProvider>);
  expect(screen.queryByRole("button", { name: "Abrir asistencia" })).not.toBeInTheDocument();
});

it("abre el drawer y envía una consulta validada con perfil activo", async () => {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ id: "fixture", rol: "Ciudadano", permisos: [], centroId: null }))
    .mockResolvedValueOnce(Response.json({ respuesta: "Respuesta de prueba.", categoria: "ITV", codigo: "OK" }));
  vi.stubGlobal("fetch", fetcher);
  const user = userEvent.setup();
  const { container } = render(<SessionProvider><AssistanceLauncher /></SessionProvider>);
  const launcher = await screen.findByRole("button", { name: "Abrir asistencia" });
  const dialog = container.querySelector("dialog")!;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  await user.click(launcher);
  expect(screen.getByRole("dialog", { name: "Asistente de AutoCheck" })).toBeVisible();
  const field = await screen.findByRole("textbox", { name: "Consulta" });
  await user.type(field, "  Horario  ");
  await user.tab();
  expect(screen.getByRole("button", { name: "Enviar consulta" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("status")).toHaveTextContent("Respuesta de prueba.");
  expect(fetcher.mock.calls[1][1]?.body).toBe('{"consulta":"Horario"}');
  await user.click(screen.getByRole("button", { name: "Cerrar" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("revalida el perfil compartido antes de ofrecer un reintento de asistencia", async () => {
  const profile = { id: "fixture", rol: "Administrador", permisos: [], centroId: null };
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(profile))
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ...profile, permisos: ["auditoria.consultar"] }));
  vi.stubGlobal("fetch", fetcher);

  function Permissions() {
    const { profile } = useSession();
    return <output aria-label="Permisos">{profile?.permisos.join(", ")}</output>;
  }

  const user = userEvent.setup();
  const { container } = render(<SessionProvider><Permissions /><AssistanceLauncher /></SessionProvider>);
  const launcher = await screen.findByRole("button", { name: "Abrir asistencia" });
  const dialog = container.querySelector("dialog")!;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  await user.click(launcher);
  await user.type(screen.getByRole("textbox", { name: "Consulta" }), "Horario");
  await user.click(screen.getByRole("button", { name: "Enviar consulta" }));

  expect(await screen.findByRole("button", { name: "Reintentar consulta" })).toBeVisible();
  expect(screen.getByLabelText("Permisos")).toHaveTextContent("auditoria.consultar");
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
    "/api/session/perfil", "/api/asistencia", "/api/session/perfil",
  ]);
});
