import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { authorize, awaitPayment, createVehicle, endpoint, freeSlot, futureSlot, idem, loginPage, startPayment } from "./fixtures/fullstack";
import { actors, ids } from "./fixtures/srs";

test.use({ actionTimeout: 12000 });

test("admin cambia el acceso de una cuenta de prueba", async ({ page, request }) => {
  const admin = await authorize(request, "admin");
  const unique = randomUUID().slice(0, 8);
  const name = "Cuenta acceso " + unique;
  const correo = "acceso-" + unique + "@example.test";
  const created = await request.post(endpoint("/api/auth/registro"), {
    data: { correo, nombre: name, contrasena: actors.citizen.contrasena },
  });
  expect(created.status()).toBe(201);
  const { usuarioId } = await created.json();
  await loginPage(page, "admin");
  await page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name: "Usuarios y roles" }).click();
  await page.getByRole("combobox", { name: "Filtrar por rol" }).selectOption("Ciudadano");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/rol=Ciudadano/);
  const pages = page.getByRole("navigation", { name: "Paginación" });
  await expect(pages.getByText("Página 1", { exact: true })).toBeVisible();
  const entry = page.getByRole("main").getByText(name, { exact: true }).filter({ visible: true });
  for (let pageNumber = 1; pageNumber <= 8 && !await entry.isVisible(); pageNumber++) {
    const next = pages.getByRole("link", { name: "Siguiente" });
    if (!await next.isVisible()) break;
    await next.click();
    await expect(page).toHaveURL(new RegExp("pagina=" + (pageNumber + 1)));
    await expect(pages.getByText("Página " + (pageNumber + 1), { exact: true })).toBeVisible();
  }
  await entry.click();
  const form = page.locator("details[open]").filter({ hasText: name });
  await form.getByRole("checkbox", { name: "Cuenta activa" }).uncheck();
  await form.getByRole("button", { name: "Guardar acceso" }).click();
  await expect(page.getByRole("main").getByText("Acceso actualizado.", { exact: true }).filter({ visible: true })).toBeVisible();
  const result = await request.get(endpoint("/api/usuarios?activo=false&tamano=20"), { headers: admin });
  expect(result.status()).toBe(200);
  expect((await result.json()).items).toEqual(expect.arrayContaining([expect.objectContaining({ id: usuarioId, activo: false })]));
});

test("admin asigna cita e inspector encuentra el vehículo por referencia", async ({ page, request }) => {
  test.setTimeout(70000);
  const citizen = await authorize(request, "citizen");
  const vehicle = await createVehicle(request, citizen);
  const slot = await freeSlot(request, citizen, futureSlot(90));
  const attempt = await startPayment(request, idem(citizen), vehicle, slot);
  const payment = await awaitPayment(request, citizen, attempt.intentoId);
  await loginPage(page, "admin");
  await page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name: "Asignar citas" }).click();
  const card = page.getByRole("main").getByText("Referencia " + payment.citaId, { exact: true }).filter({ visible: true }).locator("..");
  await card.getByRole("combobox", { name: "Inspector", exact: true }).selectOption(ids.inspector);
  await card.getByRole("button", { name: "Asignar inspector" }).click();
  await expect(page.getByRole("main").getByText("Inspector asignado.", { exact: true }).filter({ visible: true })).toBeVisible();
  const result = await request.get(endpoint("/api/citas/" + payment.citaId), { headers: citizen });
  expect(result.status()).toBe(200);
  expect(await result.json()).toMatchObject({ inspectorId: ids.inspector, estado: "CONFIRMADA" });
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/login");
  await loginPage(page, "inspector");
  const assigned = page.getByRole("listitem").filter({ hasText: payment.citaId! });
  await assigned.getByRole("link", { name: "Consultar vehículo" }).click();
  await expect(page.getByRole("heading", { name: vehicle.matricula, exact: true })).toBeVisible();
});
