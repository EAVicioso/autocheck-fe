import { expect, test } from "@playwright/test";
import type { CatalogoItem, Inspeccion, Items } from "../src/shared/api/contract.generated";
import { endpoint, idem, loginPage, prepareAssignedAppointment, prepareInspection } from "./fixtures/fullstack";

test("PA-05 / PA-06 / PA-07 / PA-10 cierra, consulta historial y emite QR/PDF desde la interfaz", async ({ request, page }, info) => {
  test.setTimeout(100_000);
  const { vehicle, payment, citizen } = await prepareAssignedAppointment(request, info.project.name === "inspector-tablet-touch" ? 11 : 7);
  await loginPage(page, "inspector");
  const appointment = page.getByRole("listitem").filter({ hasText: payment.citaId! });
  const start = appointment.getByRole("button", { name: "Iniciar inspección" });
  await expect(start).toBeVisible();
  if (info.project.name === "inspector-tablet-touch") {
    const bounds = await start.boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
    await start.tap();
  } else {
    await start.click();
  }
  await expect(page).toHaveURL(/\/inspector\/inspecciones\/[\w-]+$/);
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  const cancellation = await request.post(endpoint("/api/citas/" + payment.citaId + "/cancelacion"), {
    headers: idem(citizen), data: { motivo: "Inspección iniciada" },
  });
  expect(cancellation.status()).toBe(409);
  const close = page.getByRole("button", { name: "Cerrar inspección" });
  const save = page.getByRole("button", { name: "Guardar registro" });
  await expect(close).toBeDisabled();
  if (info.project.name === "inspector-tablet-touch") {
    for (const control of [save, close, page.getByRole("button", { name: "Agregar defecto" })]) {
      const bounds = await control.boundingBox();
      expect(bounds?.width).toBeGreaterThanOrEqual(44);
      expect(bounds?.height).toBeGreaterThanOrEqual(44);
    }
  }
  await save.click();
  await expect(page.getByText("Registro guardado.", { exact: true })).toBeVisible();
  await close.focus();
  await page.keyboard.press("Enter");
  const confirmation = page.getByRole("dialog", { name: "Confirmar resultado" });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Confirmar cierre" }).click();
  await expect(page.getByRole("heading", { name: "Aprobado" })).toBeVisible();

  await page.context().clearCookies();
  await loginPage(page, "citizen");
  await expect(page).toHaveURL(/\/ciudadano\/?$/);
  await page.getByRole("link", { name: "Historial vehicular" }).click();
  await page.getByRole("link", { name: vehicle.matricula }).click();
  await page.getByRole("link", { name: "Rechazadas" }).click();
  await expect(page).toHaveURL(/resultado=Rechazado/);
  await expect(page.getByText(/No hay inspecciones/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver detalle" })).toHaveCount(0);
  await page.getByRole("link", { name: "Aprobadas" }).click();
  await page.getByRole("link", { name: "Ver detalle" }).click();
  await expect(page).toHaveURL(new RegExp("/ciudadano/inspecciones/" + id + "$"));
  await page.getByRole("button", { name: "Solicitar certificado" }).click();
  await expect(page).toHaveURL(/\/ciudadano\/certificados\/[\w-]+$/);
  const certificateId = new URL(page.url()).pathname.split("/").at(-1)!;
  const download = page.getByRole("button", { name: "Descargar PDF" });
  await expect(download).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText(/prototipo académico sin validez legal/).filter({ visible: true })).toBeVisible();
  const downloaded = page.waitForEvent("download");
  await download.click();
  expect((await downloaded).suggestedFilename()).toBe("AutoCheck-" + certificateId + ".pdf");
  const pdfPath = "/api/certificados/" + certificateId + "/pdf";
  const pdf = await page.request.get(pdfPath);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect(pdf.headers()["cache-control"]).toContain("no-store");
  expect(pdf.headers()["content-disposition"]).toBe('attachment; filename="AutoCheck-' + certificateId + '.pdf"');
  const bytes = await pdf.body();
  expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
  expect(bytes.includes(Buffer.from("/ByteRange"))).toBe(true);
  expect((await request.get(pdfPath)).status()).toBe(401);

  await page.getByRole("link", { name: "Abrir verificación pública" }).click();
  await expect(page).toHaveURL(new RegExp("/verificar/" + certificateId + "\\?hash=[0-9a-f]{64}$"));
  const url = new URL(page.url());
  await page.context().clearCookies();
  await page.reload();
  const main = page.getByRole("main");
  await expect(main.getByText("Centro E2E")).toBeVisible();
  await expect(main.locator("dd")).toHaveCount(4);
  await expect(main.getByText(/ciudadano1@example\.test/)).toHaveCount(0);
  url.searchParams.append("hash", url.searchParams.get("hash")!);
  await page.goto(url.href);
  await expect(main.getByText("Integridad no válida", { exact: true })).toBeVisible();
  url.searchParams.set("hash", url.searchParams.get("hash") === "a".repeat(64) ? "b".repeat(64) : "a".repeat(64));
  await page.goto(url.href);
  await expect(main.getByText("Integridad no válida", { exact: true })).toBeVisible();
  await page.goto("/verificar/90000000-0000-4000-8000-000000000001?hash=" + "a".repeat(64));
  await expect(main.getByText("Certificado no encontrado", { exact: true })).toBeVisible();
});

test("PA-05 / PA-06 / PA-10 muestra el rechazo y ofrece una reinspección vinculada", async ({ request, page }, info) => {
  test.setTimeout(90_000);
  const offset = info.project.name === "inspector-tablet-touch" ? 17 : 15;
  const { inspection, vehicle, inspector } = await prepareInspection(request, offset);
  const catalog = async (type: string, query?: Record<string, string>) => {
    const resource = await request.get(endpoint("/api/catalogos/" + type), { headers: inspector, params: query });
    expect(resource.ok()).toBeTruthy();
    const body: Items<CatalogoItem> = await resource.json();
    expect(body.items.length).toBeGreaterThan(0);
    return body.items[0];
  };
  const category = await catalog("defectos-categorias-v1");
  const subcategory = await catalog("defectos-subcategorias-v1", { padreId: category.id });
  const path = endpoint("/api/inspecciones/" + inspection.id);
  const record = await request.put(path + "/registro", {
    headers: inspector, data: { versionEsperada: inspection.version, defectos: [{
      categoria: category.nombre, subcategoria: subcategory.nombre, descripcion: "Defecto grave de prueba",
      severidad: "Grave", cantidad: 1,
    }] },
  });
  expect(record.status()).toBe(200);
  const saved: Inspeccion = await record.json();
  const close = await request.post(path + "/cierre", {
    headers: idem(inspector), data: { versionEsperada: saved.version },
  });
  expect(close.status()).toBe(200);
  expect(await close.json()).toMatchObject({
    estado: "CERRADA", resultado: "Rechazado", g: 1, m: inspection.m, versionReglas: inspection.versionReglas,
  });
  const edit = await request.put(path + "/registro", {
    headers: inspector, data: { versionEsperada: saved.version, defectos: [] },
  });
  expect(edit.status()).toBe(409);

  await loginPage(page, "citizen");
  await expect(page).toHaveURL(/\/ciudadano\/?$/);
  await page.getByRole("link", { name: "Historial vehicular" }).click();
  await page.getByRole("link", { name: vehicle.matricula }).click();
  await page.getByRole("link", { name: "Rechazadas" }).click();
  await page.getByRole("link", { name: "Ver detalle" }).click();
  await expect(page.getByRole("heading", { name: "Rechazado", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Solicitar certificado" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Agendar reinspección" })).toHaveAttribute("href",
    "/ciudadano/citas/nueva?inspeccionAnteriorId=" + inspection.id,
  );
});
