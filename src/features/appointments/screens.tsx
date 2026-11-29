import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import { appointmentLabels } from "@/features/citizen/screens";
import { ActionForm } from "@/components/ui/action-form";
import { ActionLink, Button, DatePicker, Select, Textarea } from "@/components/ui/controls";
import { CountdownTimer } from "@/components/ui/countdown-timer";
import { AlertBanner, EmptyState } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/layout";
import { Pager, RecordTable } from "@/components/ui/records";
import { Stepper } from "@/components/ui/stepper";
import { dominicanDateTime, dominicanDay, isFutureInstant } from "@/shared/dates/dominican";
import { civilDay, pageIndex, pageSize, timeInstant, uuid } from "@/shared/forms/portal-input";
import type { EstadoCita, EstadoPago } from "@/shared/api/contract.generated";
import { abandonPayment, cancelAppointment, startPayment } from "./actions";
import { CheckPayment, Slots } from "./live";

type Search = Record<string, string | string[] | undefined>;
const list = "/ciudadano/citas";
const create = list + "/nueva";
const steps = ["Vehículo", "Centro", "Fecha y hora", "Confirmar"];
const bookingUrl = (values: Record<string, string | undefined>) => {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) if (value) params.set(name, value);
  return create + "?" + params.toString();
};
function idOf(value: unknown) {
  const parsed = uuid.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
function getDate(value: unknown) {
  const parsed = civilDay.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
export async function AppointmentList({ search }: { search: Search }) {
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const page = pageIndex(search.pagina);
  const raw = search.estado;
  const filter = typeof raw === "string" && Object.hasOwn(appointmentLabels, raw) ? raw as EstadoCita : undefined;
  const desde = getDate(search.desde);
  const hasta = getDate(search.hasta);
  const result = await portalRequest("GET /api/citas", { query: { estado: filter, desde, hasta, pagina: page, tamano: pageSize } });
  return <>
    <PageHeader title="Mis citas" description="Consulta y administra tus citas de inspección." actions={<ActionLink href={create}>Agendar inspección</ActionLink>} />
    {search.retencion === "liberada" && <AlertBanner>Se liberó la retención del horario.</AlertBanner>}
    <Card><form action={list} className="flex flex-wrap items-end gap-4">
      <label className="space-y-1"><span>Estado</span><Select name="estado" defaultValue={filter ?? ""}>
        <option value="">Todas</option>{Object.entries(appointmentLabels).map(([code,label]) => <option key={code} value={code}>{label}</option>)}
      </Select></label>
      <label className="space-y-1"><span>Desde</span><DatePicker name="desde" defaultValue={desde} /></label>
      <label className="space-y-1"><span>Hasta</span><DatePicker name="hasta" defaultValue={hasta} /></label>
      <Button type="submit">Filtrar</Button>
    </form></Card>
    {result?.ok ? <>
      <RecordTable title="Historial de citas" columns={["Fecha y hora", "Estado", "Tipo", "Acciones"]} rows={result.body.items.map(cita => ({
        id: cita.id, cells: [dominicanDateTime(cita.inicioUtc), appointmentLabels[cita.estado],
          cita.inspeccionAnteriorId ? "Reinspección" : "Inspección", <Link key="detail" href={list + "/" + cita.id}>Ver detalle</Link>],
      }))} empty="No hay citas para estos filtros." />
      <Pager path={list} page={page} more={result.body.items.length === pageSize} filters={{ estado: filter, desde, hasta }} />
    </> : <AlertBanner variant="error">{portalError(result)}</AlertBanner>}
  </>;
}

export async function BookingScreen({ search }: { search: Search }) {
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const vehicle = idOf(search.vehiculo);
  const center = idOf(search.centro);
  const previous = idOf(search.anterior);
  const day = getDate(search.fecha) || dominicanDay();
  const ramp = idOf(search.rampa);
  const instant = timeInstant.safeParse(search.inicio);
  const page = pageIndex(search.pagina);
  const current = !vehicle ? 0 : !center ? 1 : !ramp || !instant.success ? 2 : 3;
  return <>
    <Link href={list}>Volver a mis citas</Link>
    <PageHeader title="Agendar inspección" />
    <Card><Stepper steps={steps} current={current} label="Progreso de la cita" /></Card>
    {!vehicle ? <SelectVehicle page={page} /> : !center ?
      <SelectCenter vehicle={vehicle} previous={previous} page={page} /> : !ramp || !instant.success ?
      <SelectDay vehicle={vehicle} center={center} previous={previous} day={day} /> :
      <ConfirmBooking vehicle={vehicle} center={center} previous={previous} day={day} ramp={ramp} instant={instant.data} />}
  </>;
}

async function SelectVehicle({ page }: { page: number }) {
  const result = await portalRequest("GET /api/vehiculos", { query: { pagina: page, tamano: pageSize } });
  if (!result?.ok) return <AlertBanner variant="error">{portalError(result)}</AlertBanner>;
  return <>
    <Card className="space-y-4">
      <h2 className="text-xl font-semibold">Selecciona el vehículo</h2>
      <p className="text-muted">Para reagendar una reinspección, abre el resultado rechazado en el historial.</p>
      {result.body.items.length ? <div className="grid gap-3 sm:grid-cols-2">{result.body.items.map(item =>
        <ActionLink secondary key={item.id} href={bookingUrl({ vehiculo: item.id })}>{item.matricula} · {item.anio}</ActionLink>)}</div> :
        <EmptyState message="Registra un vehículo antes de solicitar una cita." />}
      <ActionLink secondary href="/ciudadano/vehiculos/nuevo">Registrar vehículo</ActionLink>
    </Card>
    <Pager path={create} page={page} more={result.body.items.length === pageSize} />
  </>;
}

async function SelectCenter({ vehicle, previous, page }: { vehicle: string; previous?: string; page: number }) {
  const result = await portalRequest("GET /api/centros", { query: { pagina: page, tamano: pageSize } });
  if (!result?.ok) return <AlertBanner variant="error">{portalError(result)}</AlertBanner>;
  return <>
    <div><h2 className="text-xl font-semibold">Selecciona un centro</h2>
      <p className="text-muted">{previous ? "Reinspección vinculada al resultado previo." : "Elige un centro de inspección activo."}</p>
    </div>
    {result.body.items.length ? <div className="grid gap-4 sm:grid-cols-2">
      {result.body.items.map(item => <Card key={item.id} className="space-y-3">
        <h2 className="text-lg font-semibold">{item.nombre}</h2><p className="text-muted">{item.direccion}</p>
        <ActionLink href={bookingUrl({ vehiculo: vehicle, anterior: previous, centro: item.id })}>Seleccionar centro</ActionLink>
      </Card>)}
    </div> : <EmptyState message="No hay centros disponibles en esta página." />}
    <Pager path={create} page={page} more={result.body.items.length === pageSize} filters={{ vehiculo: vehicle, anterior: previous }} />
    <Link href={create}>Cambiar vehículo</Link>
  </>;
}

async function SelectDay({ vehicle, center, previous, day }: { vehicle: string; center: string; previous?: string; day: string }) {
  const [detail, availability] = await Promise.all([
    portalRequest("GET /api/centros/{id}", { params: { id: center } }),
    portalRequest("GET /api/centros/{id}/disponibilidad", { params: { id: center }, query: { fecha: day } }),
  ]);
  const path = bookingUrl({ vehiculo: vehicle, centro: center, fecha: day, anterior: previous });
  return <Card className="space-y-4">
    <h2 className="text-xl font-semibold">Fecha y hora</h2>
    {detail?.ok && <p>{detail.body.centro.nombre} · {detail.body.centro.direccion}</p>}
    <Link href={bookingUrl({ vehiculo: vehicle, anterior: previous })}>Cambiar centro</Link>
    <form action={create} className="flex flex-wrap items-end gap-4">
      <input type="hidden" name="vehiculo" value={vehicle} /><input type="hidden" name="centro" value={center} />
      {previous && <input type="hidden" name="anterior" value={previous} />}
      <label className="space-y-1"><span>Fecha (Santo Domingo)</span><DatePicker name="fecha" defaultValue={day} min={dominicanDay()} required /></label>
      <Button type="submit">Consultar horarios</Button>
    </form>
    {availability?.ok ? <Slots key={center + day} center={center} day={day} initial={availability.body.bloques} base={path}
      ramps={Object.fromEntries(detail?.ok ? detail.body.rampas.map(value => [value.id, value.nombre]) : [])} /> :
      <AlertBanner variant="error">{portalError(availability)} <Link href={path}>Volver a consultar</Link></AlertBanner>}
  </Card>;
}

async function ConfirmBooking({ vehicle, center, previous, day, ramp, instant }: {
  vehicle: string; center: string; previous?: string; day: string; ramp: string; instant: string;
}) {
  const [car, facility] = await Promise.all([
    portalRequest("GET /api/vehiculos/{id}", { params: { id: vehicle } }),
    portalRequest("GET /api/centros/{id}", { params: { id: center } }),
  ]);
  if (!car?.ok) return <AlertBanner variant="error">{portalError(car)}</AlertBanner>;
  if (!facility?.ok) return <AlertBanner variant="error">{portalError(facility)}</AlertBanner>;
  return <Card className="max-w-3xl space-y-5">
    <h2 className="text-xl font-semibold">Resumen y pago de prueba</h2>
    <dl className="grid gap-3 sm:grid-cols-2">
      <div><dt className="text-muted">Vehículo</dt><dd>{car.body.matricula}</dd></div>
      <div><dt className="text-muted">Centro</dt><dd>{facility.body.centro.nombre}</dd></div>
      <div><dt className="text-muted">Fecha y hora</dt><dd>{dominicanDateTime(instant)} (Santo Domingo)</dd></div>
      <div><dt className="text-muted">Servicio</dt><dd>{previous ? "Reinspección" : "Inspección"}</dd></div>
    </dl>
    <AlertBanner>Pago simulado. El sistema retiene el horario por cinco minutos y muestra el monto informado por la API.</AlertBanner>
    <ActionForm action={startPayment.bind(null, { vehiculoId: vehicle, centroId: center, rampaId: ramp, inicioUtc: instant, inspeccionAnteriorId: previous }, randomUUID())} submit="Simular pago">
      <label className="block space-y-1"><span>Escenario de prueba</span><Select name="escenario" defaultValue="APROBADO">
        <option value="APROBADO">Aprobar pago</option><option value="RECHAZADO">Rechazar pago</option><option value="ERROR">Simular error</option>
      </Select></label>
    </ActionForm>
    <Link href={bookingUrl({ vehiculo: vehicle, centro: center, fecha: day, anterior: previous })}>Cambiar horario</Link>
  </Card>;
}

export async function AppointmentDetail({ id, cancelled }: { id: string; cancelled: boolean }) {
  if (!uuid.safeParse(id).success) notFound();
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const result = await portalRequest("GET /api/citas/{id}", { params: { id } });
  if (!result?.ok) return <AlertBanner variant="error">{portalError(result)}</AlertBanner>;
  const cita = result.body;
  const [center, vehicle] = await Promise.all([
    portalRequest("GET /api/centros/{id}", { params: { id: cita.centroId } }),
    portalRequest("GET /api/vehiculos/{id}", { params: { id: cita.vehiculoId } }),
  ]);
  const canCancel = cita.estado === "CONFIRMADA" && isFutureInstant(cita.inicioUtc);
  return <>
    <Link href={list}>Volver a mis citas</Link>
    <PageHeader title="Detalle de la cita" />
    {cancelled && cita.estado === "CANCELADA" && <AlertBanner>Cita cancelada.</AlertBanner>}
    <Card className="space-y-4">
      <h2 className="text-xl font-semibold">{appointmentLabels[cita.estado]}</h2>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="text-muted">Referencia</dt><dd>{cita.id}</dd></div>
        <div><dt className="text-muted">Fecha y hora</dt><dd>{dominicanDateTime(cita.inicioUtc)} (Santo Domingo)</dd></div>
        <div><dt className="text-muted">Centro</dt><dd>{center?.ok ? center.body.centro.nombre : "No disponible"}</dd></div>
        <div><dt className="text-muted">Vehículo</dt><dd>{vehicle?.ok ? vehicle.body.matricula : "No disponible"}</dd></div>
      </dl>
      {cita.inspeccionAnteriorId && <Link href={"/ciudadano/inspecciones/" + cita.inspeccionAnteriorId}>Ver inspección anterior</Link>}
      {cita.estado === "COMPLETADA" && <ActionLink secondary href={"/ciudadano/historial/" + cita.vehiculoId}>Consultar resultado</ActionLink>}
      {cita.estado === "CANCELADA" && <ActionLink secondary href={bookingUrl({ vehiculo: cita.vehiculoId, anterior: cita.inspeccionAnteriorId ?? undefined })}>Elegir otro horario</ActionLink>}
    </Card>
    {canCancel && <Card className="space-y-4">
      <h2 className="text-lg font-semibold">Cancelar cita</h2>
      <p className="text-muted">Se liberará el horario. Después de cancelar puedes reservar otro.</p>
      <ActionForm action={cancelAppointment.bind(null, cita.id, randomUUID())} submit="Confirmar cancelación" danger>
        <label className="block space-y-1"><span>Motivo</span><Textarea name="motivo" required maxLength={300} /></label>
      </ActionForm>
    </Card>}
  </>;
}

const paymentLabels: Record<EstadoPago, string> = {
  PENDIENTE: "Pago en proceso", APROBADO: "Pago aprobado", RECHAZADO: "Pago rechazado",
  ERROR: "Error en la simulación", VENCIDO: "Retención vencida", ABANDONADO: "Retención abandonada", REVERTIDO: "Pago revertido",
};
export async function PaymentDetail({ id }: { id: string }) {
  if (!uuid.safeParse(id).success) notFound();
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const result = await portalRequest("GET /api/pagos/intentos/{id}", { params: { id } });
  if (!result?.ok) return <AlertBanner variant="error">{portalError(result)}</AlertBanner>;
  const payment = result.body;
  const confirmed = payment.estado === "APROBADO" && payment.citaId
    ? await portalRequest("GET /api/citas/{id}", { params: { id: payment.citaId } }) : null;
  return <>
    <PageHeader title="Estado del pago de prueba" />
    <Card className="max-w-2xl space-y-4">
      <h2 className="text-xl font-semibold">{paymentLabels[payment.estado] ?? "Estado no disponible"}</h2>
      <p>{new Intl.NumberFormat("es-DO", { style: "currency", currency: payment.moneda }).format(payment.monto)}</p>
      {payment.estado === "PENDIENTE" ? <>
        <p>Tiempo restante <CountdownTimer expiresAtUtc={payment.expiraUtc} /></p>
        <CheckPayment expiresAt={payment.expiraUtc} />
        <ActionForm action={abandonPayment.bind(null, payment.retencionId)} submit="Liberar horario" danger />
      </> : confirmed?.ok ? <>
        <AlertBanner>Cita {appointmentLabels[confirmed.body.estado].toLowerCase()} · {dominicanDateTime(confirmed.body.inicioUtc)}.</AlertBanner>
        <ActionLink href={list + "/" + confirmed.body.id}>Ver cita</ActionLink>
      </> : payment.estado === "APROBADO" ? <>
        <AlertBanner>El pago fue aprobado. Vuelve a consultar la cita para confirmar la reserva.</AlertBanner>
        <CheckPayment expiresAt={payment.expiraUtc} />
      </> : <ActionLink href={create}>Seleccionar otro horario</ActionLink>}
    </Card>
  </>;
}
