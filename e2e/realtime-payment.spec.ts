import { expect, test, type APIRequestContext, type Page, type WebSocketRoute } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { Operations, Pago } from "../src/shared/api/contract.generated";
import { dominicanDay } from "../src/shared/dates/dominican";
import { awaitPayment, authorize, createVehicle, endpoint, freeSlot, futureSlot, idem, loginPage } from "./fixtures/fullstack";
import { actors, ids, testCedula } from "./fixtures/srs";

const realtimePath = /\/realtime\/v1\/websocket\?/;
const topic = "disponibilidad:" + ids.center;
const paymentPath = "/api/pagos/intentos";
type HoldResponse = Operations["POST /api/pagos/intentos"]["success"]["body"];

test.skip(process.env.AUTOCHECK_E2E_FULLSTACK !== "1", "Requiere la API .NET y Supabase Realtime.");

async function prepareCitizens(request: APIRequestContext, offset: number) {
  const credentials = {
    correo: "realtime-" + randomUUID() + "@example.test",
    contrasena: actors.citizen.contrasena,
  };
  const [first, signup] = await Promise.all([
    authorize(request, "citizen"),
    request.post(endpoint("/api/auth/registro"), { data: { ...credentials, nombre: "Segundo titular", cedula: testCedula() } }),
  ]);
  expect(signup.status()).toBe(201);
  const login = await request.post(endpoint("/api/auth/login"), { data: credentials });
  expect(login.status()).toBe(200);
  const { accessToken } = await login.json();
  const second = { Authorization: "Bearer " + accessToken };
  const [vehicleA, vehicleB, starts] = await Promise.all([
    createVehicle(request, first),
    createVehicle(request, second),
    freeSlot(request, first, futureSlot(offset)),
  ]);
  const data = { centroId: ids.center, rampaId: ids.ramp, inicioUtc: starts };
  return { credentials, first, second, vehicleA, vehicleB, data, starts };
}

async function openSlots(page: Page, vehicle: string, starts: string, account: Parameters<typeof loginPage>[1]) {
  let subscriptions = 0;
  let broadcasts = 0;
  page.on("websocket", (socket) => {
    if (!realtimePath.test(socket.url())) return;
    socket.on("framereceived", ({ payload }) => {
      const frame = String(payload);
      if (frame.includes(topic) && frame.includes("phx_reply") && frame.includes('"status":"ok"')) subscriptions++;
      if (frame.includes(topic) && frame.includes("actualizada")) broadcasts++;
    });
  });
  await loginPage(page, account);
  await expect(page.getByRole("heading", { name: "Área ciudadana" })).toBeVisible();
  const search = new URLSearchParams({ vehiculo: vehicle, centro: ids.center, fecha: dominicanDay(new Date(starts)) });
  await page.goto("/ciudadano/citas/nueva?" + search);
  const slot = page.getByRole("list", { name: "Horarios libres" })
    .locator('a[href*="' + new URLSearchParams({ inicio: starts }) + '"]');
  await expect(slot).toBeVisible();
  await expect.poll(() => subscriptions, { timeout: 10_000 }).toBeGreaterThan(0);
  return { slot, subscriptions: () => subscriptions, broadcasts: () => broadcasts };
}

function rereadAvailability(page: Page) {
  return page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/availability/" + ids.center && response.ok(), { timeout: 12_000 });
}

test("IC-03 reconcilia dos titulares, cancelación y reconexión mediante REST", async ({ page, browser, request }) => {
  test.setTimeout(75_000);
  const { first, second, vehicleA, vehicleB, credentials, data, starts } = await prepareCitizens(request, 29);
  const observerContext = await browser.newContext({ ignoreHTTPSErrors: true });
  try {
    const observer = await observerContext.newPage();
    let offline = false;
    let liveSocket: WebSocketRoute | undefined;
    await observer.routeWebSocket(realtimePath, (socket) => {
      if (offline) {
        void socket.close({ code: 1012 });
      } else {
        const upstream = socket.connectToServer();
        liveSocket = socket;
        socket.onClose(() => { void upstream.close(); });
        upstream.onClose(() => { void socket.close({ code: 1012 }); });
      }
    });
    const [ownerView, observerView] = await Promise.all([
      openSlots(page, vehicleA.id, starts, "citizen"),
      openSlots(observer, vehicleB.id, starts, credentials),
    ]);
    const initial = [ownerView.broadcasts(), observerView.broadcasts()];
    const ownerRead = rereadAvailability(page);
    const observerRead = rereadAvailability(observer);
    const contenders = [
      { headers: idem(first), vehiculoId: vehicleA.id },
      { headers: idem(second), vehiculoId: vehicleB.id },
    ];
    const results = await Promise.all(contenders.map(({ headers, vehiculoId }) =>
      request.post(endpoint(paymentPath), { headers, data: { ...data, vehiculoId, demoraSegundos: 8 } })));
    expect(results.map((result) => result.status()).sort()).toEqual([201, 409]);
    const winnerIndex = results.findIndex((result) => result.status() === 201);
    expect(await results[1 - winnerIndex].json()).toMatchObject({ codigo: "BLOQUE_NO_DISPONIBLE" });
    const hold = await results[winnerIndex].json() as HoldResponse;
    await Promise.all([ownerRead, observerRead]);
    await expect.poll(ownerView.broadcasts).toBeGreaterThan(initial[0]);
    await expect.poll(observerView.broadcasts).toBeGreaterThan(initial[1]);
    await expect(ownerView.slot).toHaveCount(0);
    await expect(observerView.slot).toHaveCount(0);

    const winner = contenders[winnerIndex].headers;
    const payment = await awaitPayment(request, winner, hold.intentoId);
    expect(payment.citaId).toBeTruthy();
    const previousSubscriptions = observerView.subscriptions();
    offline = true;
    expect(liveSocket).toBeDefined();
    await liveSocket!.close({ code: 1012 });

    // Cancel with the wire disconnected for the second citizen. A late frame
    // from confirmation cannot satisfy the slot assertion below.
    const ownerBroadcasts = ownerView.broadcasts();
    const refreshAfterCancel = rereadAvailability(page);
    const cancellation = await request.post(endpoint("/api/citas/" + payment.citaId + "/cancelacion"), {
      headers: idem(winner), data: { motivo: "Cancelación de prueba Realtime" },
    });
    expect(cancellation.status()).toBe(200);
    await refreshAfterCancel;
    await expect.poll(ownerView.broadcasts).toBeGreaterThan(ownerBroadcasts);
    await expect(ownerView.slot).toBeVisible();
    await expect(observerView.slot).toHaveCount(0);

    const recovered = rereadAvailability(observer);
    offline = false;
    await expect.poll(observerView.subscriptions, { timeout: 12_000 }).toBeGreaterThan(previousSubscriptions);
    const snapshot = await (await recovered).json();
    expect(snapshot.bloques).toContainEqual(expect.objectContaining({ inicioUtc: starts, rampaId: ids.ramp, estado: "LIBRE" }));
    await expect(observerView.slot).toBeVisible();
  } finally {
    await observerContext.close();
  }
});

test("PA-03/04 libera al vencer, muestra el vencimiento y revierte una aprobación tardía sin cita", async ({
  page, browser, request,
}, info) => {
  test.setTimeout(380_000);
  const { first, vehicleA, vehicleB, credentials, data, starts } = await prepareCitizens(request, 33);
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  try {
    const observer = await context.newPage();
    const [view] = await Promise.all([
      openSlots(observer, vehicleB.id, starts, credentials),
      loginPage(page, "citizen"),
    ]);
    await expect(page.getByRole("heading", { name: "Área ciudadana" })).toBeVisible();
    const beforeHold = view.broadcasts();
    // Only the sandbox delay is selectable through the API; the browser uses
    // the real status route, API clock, and deadline returned by .NET.
    const start = await request.post(endpoint(paymentPath), {
      headers: idem(first), data: { ...data, vehiculoId: vehicleA.id, demoraSegundos: 325 },
    });
    expect(start.status()).toBe(201);
    const hold = await start.json() as HoldResponse;
    const expiration = Date.parse(hold.expiraUtc);
    expect(expiration - Date.now()).toBeGreaterThan(285_000);
    expect(expiration - Date.now()).toBeLessThanOrEqual(305_000);

    await page.goto("/ciudadano/pagos/" + hold.intentoId);
    await expect(page.getByRole("timer")).toBeVisible();
    await expect(page.getByText("Esperando el resultado del pago", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect.poll(view.broadcasts).toBeGreaterThan(beforeHold);
    await expect(view.slot).toHaveCount(0);
    const beforeExpiry = view.broadcasts();
    const remaining = () => Math.max(0, expiration - Date.now());
    const payment = () => request.get(endpoint(paymentPath + "/" + hold.intentoId), { headers: first });
    const paymentState = async () => {
      const response = await payment();
      expect(response.status()).toBe(200);
      return (await response.json() as Pago).estado;
    };

    await Promise.all([
      expect(page.getByText("La retención venció. Elige otro horario.", { exact: true }).filter({ visible: true }))
        .toBeVisible({ timeout: remaining() + 12_000 }),
      expect.poll(view.broadcasts, { timeout: remaining() + 12_000, intervals: [remaining(), 500] })
        .toBeGreaterThan(beforeExpiry),
      expect(view.slot).toBeVisible({ timeout: remaining() + 12_000 }),
    ]);
    expect(await paymentState()).toBe("VENCIDO");
    await expect(page.getByRole("timer")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Seleccionar otro horario" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver cita" })).toHaveCount(0);

    await expect.poll(paymentState, { timeout: 40_000, intervals: [1_000] }).toBe("REVERTIDO");
    await page.getByRole("button", { name: "Consultar estado" }).click();
    await expect(page.getByText("El pago simulado fue revertido. Elige otro horario.", { exact: true })
      .filter({ visible: true })).toBeVisible();
    expect(await (await payment()).json()).toMatchObject({ estado: "REVERTIDO", citaId: null, reversionId: expect.any(String) });
    await info.attach("vencimiento-real", { contentType: "application/json", body: JSON.stringify({
      intentoId: hold.intentoId, expiraUtc: hold.expiraUtc, estados: ["PENDIENTE", "VENCIDO", "REVERTIDO"],
      citaId: null, broadcastDeExpiracion: true,
    }) });
  } finally {
    await context.close();
  }
});
