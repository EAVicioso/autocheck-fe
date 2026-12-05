import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { dominicanDay } from "../src/shared/dates/dominican";
import { awaitPayment, authorize, createVehicle, endpoint, freeSlot, futureSlot, idem, startPayment } from "./fixtures/fullstack";
import { actors, ids, limits, testCedula } from "./fixtures/srs";

test("PA-03 / PA-04 / PA-12 seleccionar horario no retiene; pago crea retención idempotente", async ({ request }) => {
  const citizen = await authorize(request, "citizen");
  const vehicle = await createVehicle(request, citizen);
  const starts = await freeSlot(request, citizen, futureSlot(3));
  const url = endpoint("/api/centros/" + ids.center + "/disponibilidad?fecha=" + dominicanDay(starts));
  for (let read = 0; read < 2; read++) {
    const result = await request.get(url, { headers: citizen });
    expect(result.status()).toBe(200);
    const { bloques } = await result.json();
    const selected = bloques.find((block: { inicioUtc: string; rampaId: string }) =>
      Date.parse(block.inicioUtc) === Date.parse(starts) && block.rampaId === ids.ramp);
    expect(selected?.estado).toBe("LIBRE");
  }

  const mutation = idem(citizen);
  const before = Date.now();
  const payment = await startPayment(request, mutation, vehicle, starts);
  const ttl = Math.round((Date.parse(payment.expiraUtc) - before) / 1000);
  expect(ttl).toBeGreaterThanOrEqual(limits.retentionSeconds[0]);
  expect(ttl).toBeLessThanOrEqual(limits.retentionSeconds[2]);
  expect(await startPayment(request, mutation, vehicle, starts)).toEqual(payment);
  const paid = await awaitPayment(request, citizen, payment.intentoId);
  expect(paid.citaId).toBeTruthy();
});

test("PA-03a dos titulares que compiten por la misma rampa obtienen un solo intento", async ({ request }) => {
  const first = await authorize(request, "citizen");
  const other = { correo: "competencia-" + randomUUID() + "@example.test", contrasena: actors.citizen.contrasena };
  expect((await request.post(endpoint("/api/auth/registro"), { data: { ...other, nombre: "Ciudadano E2E", cedula: testCedula() } })).status()).toBe(201);
  const login = await request.post(endpoint("/api/auth/login"), { data: other });
  expect(login.status()).toBe(200);
  const { accessToken } = await login.json();
  const second = { Authorization: "Bearer " + accessToken };
  const [vehicleOne, vehicleTwo] = await Promise.all([createVehicle(request, first), createVehicle(request, second)]);
  const inicioUtc = futureSlot(26);
  const results = await Promise.all([first, second].map((headers, index) =>
    request.post(endpoint("/api/pagos/intentos"), {
      headers: idem(headers),
      data: { vehiculoId: [vehicleOne, vehicleTwo][index].id, centroId: ids.center, rampaId: ids.ramp, inicioUtc, demoraSegundos: 4 },
    })));
  expect(results.map((response) => response.status()).sort()).toEqual([201, 409]);
  const conflict = results.find((response) => response.status() === 409);
  expect(await conflict?.json()).toMatchObject({ codigo: "BLOQUE_NO_DISPONIBLE" });
});
