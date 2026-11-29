import Link from "next/link";
import { BarChart3, Building2, CalendarCheck, ShieldCheck, TriangleAlert, UsersRound } from "lucide-react";
import { ActionLink, Button, DatePicker, Input } from "@/components/ui/controls";
import { AlertBanner } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/layout";
import { Pager, RecordTable } from "@/components/ui/records";
import { StatCard, UpdatedAt } from "@/components/ui/statistics";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import { dominicanDateTime, dominicanDay } from "@/shared/dates/dominican";
import { civilDay, pageIndex, pageSize, queryText, timeInstant, uuid } from "@/shared/forms/portal-input";
import type { Metricas } from "@/shared/api/contract.generated";
import { adminAccess } from "./access";

type Search = Record<string, string | string[] | undefined>;
function date(value: unknown) {
  const parsed = civilDay.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
function identifier(value: unknown) {
  const parsed = uuid.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
const percent = (value: number | null) => value === null ? null
  : new Intl.NumberFormat("es-DO", { maximumFractionDigits: 1, style: "percent" }).format(value / 100);

function MetricsCards({ metrics }: { metrics: Metricas }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {[
      { title: "Inspecciones cerradas", value: metrics.cerradas },
      { title: "Aprobadas", value: metrics.aprobadas },
      { title: "Rechazadas", value: metrics.rechazadas },
      { title: "Porcentaje de rechazo", value: percent(metrics.porcentajeRechazo) },
    ].map(metric => <StatCard {...metric} key={metric.title} closed={metrics.cerradas} updatedAt={metrics.ultimaActualizacionUtc} />)}
  </div>;
}

async function WeeklyVolume({ today, center }: { today: string; center?: string }) {
  const last = Date.parse(today + "T12:00:00Z");
  const days = Array.from({ length: 7 }, (_, index) => new Date(last - (6 - index) * 86400000).toISOString().slice(0, 10));
  const responses = await Promise.all(days.map(day => portalRequest("GET /api/reportes/inspecciones", {
    query: { desde: day, hasta: day, centroId: center, tamano: 1 },
  })));
  const points = days.map((day, index) => {
    const response = responses[index];
    return { day, volume: response?.ok ? response.body.cerradas : null };
  });
  const maximum = Math.max(1, ...points.map(point => point.volume ?? 0));
  return <Card className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">Inspecciones en los últimos 7 días</h2>
      <Link href="/admin/reportes">Ver reportes</Link>
    </div>
    {points.some(point => point.volume === null) && <p className="text-sm text-muted">Hay días cuyos totales no se pudieron consultar.</p>}
    <ul className="grid grid-cols-7 items-end gap-1 rounded-control bg-brand-tint/30 p-2 sm:gap-3 sm:p-4">
      {points.map(({ day, volume }) => <li key={day} className="flex min-w-0 flex-col items-center text-xs">
        <div className="flex h-24 w-full flex-col items-center justify-end sm:h-36">
          <span className="font-semibold">{volume ?? "—"}</span>
          <span aria-hidden className="w-full max-w-12 rounded-t-control bg-brand-primary"
            style={{ height: ((volume ?? 0) / maximum * 80) + "%" }} />
        </div>
        <time dateTime={day} className="mt-2 whitespace-nowrap">{day.slice(8)}/{day.slice(5, 7)}</time>
      </li>)}
    </ul>
  </Card>;
}

export async function AdminDashboard() {
  const admin = await requireRole("Administrador");
  if (!admin) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const today = dominicanDay();
  const metrics = admin.permisos.includes("auditoria.consultar")
    ? await portalRequest("GET /api/reportes/inspecciones", { query: { desde: today, hasta: today, centroId: admin.centroId ?? undefined } })
    : null;
  const links = [
    { allowed: admin.permisos.includes("centros.gestionar"), href: "/admin/centros", title: "Centros y rampas", text: "Configura la operación y los horarios.", icon: Building2 },
    { allowed: admin.permisos.includes("centros.gestionar"), href: "/admin/citas", title: "Asignación de citas", text: "Organiza el trabajo del centro.", icon: CalendarCheck },
    { allowed: admin.permisos.includes("usuarios.gestionar"), href: "/admin/usuarios", title: "Usuarios y roles", text: "Gestiona los accesos asignados.", icon: UsersRound },
    { allowed: admin.permisos.includes("auditoria.consultar"), href: "/admin/reportes", title: "Reportes y alertas", text: "Consulta los resultados consolidados.", icon: BarChart3 },
    { allowed: admin.permisos.includes("auditoria.consultar") && admin.centroId === null, href: "/admin/auditoria", title: "Auditoría", text: "Revisa los eventos operativos.", icon: ShieldCheck },
  ];
  return <>
    <Card className="border-brand-tint bg-brand-tint/35">
      <PageHeader title="Área administrativa" description={admin.centroId ? "Resumen operativo de tu centro." : "Resumen nacional de operaciones · INTRANT."} />
    </Card>
    {metrics?.ok ? <>
      <MetricsCards metrics={metrics.body} />
      <WeeklyVolume today={today} center={admin.centroId ?? undefined} />
    </> : metrics && <AlertBanner variant="error">{portalError(metrics)}</AlertBanner>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{links.filter(link => link.allowed).map(link => {
      const Icon = link.icon;
      return <Card key={link.href} className="space-y-3">
        <span className="grid size-10 place-items-center rounded-control bg-brand-tint text-brand-primary"><Icon aria-hidden /></span>
        <h2 className="text-lg font-semibold"><Link href={link.href}>{link.title}</Link></h2>
        <p className="text-muted">{link.text}</p>
      </Card>;
    })}</div>
  </>;
}

export async function Reports({ search }: { search: Search }) {
  const admin = await adminAccess("auditoria.consultar");
  if (!admin) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const today = dominicanDay();
  const desde = date(search.desde) ?? today;
  const hasta = date(search.hasta) ?? desde;
  const centroId = admin.centroId ?? identifier(search.centroId);
  const rampaId = identifier(search.rampaId);
  const inspectorId = identifier(search.inspectorId);
  const page = pageIndex(search.pagina);
  const filters = { desde, hasta, centroId, rampaId, inspectorId };
  const query = { ...filters, pagina: page, tamano: pageSize };
  const alertsView = search.vista === "alertas";
  const path = "/admin/reportes";
  const [metrics, alerts] = await Promise.all([
    alertsView ? null : portalRequest("GET /api/reportes/inspecciones", { query }),
    alertsView ? portalRequest("GET /api/reportes/alertas", { query }) : null,
  ]);
  return <>
    <PageHeader title={alertsView ? "Alertas operativas" : "Reportes de inspección"} description="Periodo de cierre en hora de Santo Domingo." actions={
      <ActionLink secondary href={{ pathname: path, query: { ...filters, vista: alertsView ? undefined : "alertas" } }}>{alertsView ? "Ver reportes" : "Ver alertas"}</ActionLink>
    } />
    <Card><form action={path} className="space-y-4">
      {alertsView && <input type="hidden" name="vista" value="alertas" />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label><span>Desde</span><DatePicker name="desde" defaultValue={desde} required /></label>
        <label><span>Hasta</span><DatePicker name="hasta" defaultValue={hasta} required /></label>
        {admin.centroId === null && <label><span>ID del centro</span><Input name="centroId" defaultValue={centroId} maxLength={36} /></label>}
        <label><span>ID de rampa</span><Input name="rampaId" defaultValue={rampaId} maxLength={36} /></label>
        <label><span>ID de inspector</span><Input name="inspectorId" defaultValue={inspectorId} maxLength={36} /></label>
      </div>
      <Button type="submit">Aplicar filtros</Button>
    </form></Card>
    {metrics?.ok && <>
      <MetricsCards metrics={metrics.body} />
      <RecordTable title="Inspecciones por día y rampa" columns={["Día", "Centro", "Rampa", "Cerradas", "Aprobadas", "Rechazadas"]} rows={metrics.body.items.map(item => ({
        id: [item.dia,item.centroId,item.rampaId,item.inspectorId].join("-"), cells: [item.dia, item.centroId, item.rampaId, item.cerradas, item.aprobadas, item.rechazadas],
      }))} />
      <Pager path={path} page={page} more={metrics.body.items.length === pageSize} filters={filters} />
    </>}
    {alerts?.ok && <>
      <UpdatedAt at={alerts.body.ultimaActualizacionUtc} />
      <AlertBanner><span className="flex items-center gap-2"><TriangleAlert aria-hidden className="size-5 shrink-0" /> Las alertas son preventivas y requieren revisión del contexto.</span></AlertBanner>
      <RecordTable title="Ventanas con alerta" columns={["Fecha", "Centro", "Inspector", "Aprobadas", "Periodo"]} rows={alerts.body.items.map(item => ({
        id: item.id, cells: [item.fecha, item.centroId, item.inspectorId, item.aprobadas + " de " + item.total + " (" + percent(item.porcentaje) + ")",
          dominicanDateTime(item.desdeUtc) + " – " + dominicanDateTime(item.hastaUtc)],
      }))} empty="No hay alertas para este periodo." />
      <Pager path={path} page={page} more={alerts.body.items.length === pageSize} filters={{ ...filters, vista: "alertas" }} />
    </>}
    {metrics && !metrics.ok && <AlertBanner variant="error">{portalError(metrics)}</AlertBanner>}
    {alerts && !alerts.ok && <AlertBanner variant="error">{portalError(alerts)}</AlertBanner>}
    {!metrics && !alerts && <AlertBanner variant="error">{portalError(null)}</AlertBanner>}
  </>;
}

export async function Audit({ search }: { search: Search }) {
  if (!await adminAccess("auditoria.consultar", { global: true })) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const page = pageIndex(search.pagina);
  const operation = queryText(search.operacion, 128);
  const entity = queryText(search.entidad, 256);
  const actor = identifier(search.actorId);
  const cursor = queryText(search.cursor, 1024);
  const from = date(search.desde);
  const to = date(search.hasta);
  const path = "/admin/auditoria";
  const result = await portalRequest("GET /api/auditorias", { query: {
    operacion: operation, entidad: entity, actorId: actor, cursor, pagina: cursor ? undefined : page, tamano: pageSize,
    desdeUtc: from && timeInstant.parse(from + "T00:00:00-04:00"),
    hastaUtc: to && timeInstant.parse(to + "T23:59:59.9999999-04:00"),
  } });
  return <>
    <PageHeader title="Auditoría" description="Consulta eventos registrados por el backend." />
    <Card><form action={path} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label><span>Operación exacta</span><Input name="operacion" defaultValue={operation} maxLength={128} /></label>
        <label><span>Entidad exacta</span><Input name="entidad" defaultValue={entity} maxLength={256} /></label>
        <label><span>ID del actor</span><Input name="actorId" defaultValue={actor} maxLength={36} /></label>
        <label><span>Desde (Santo Domingo)</span><DatePicker name="desde" defaultValue={from} /></label>
        <label><span>Hasta (Santo Domingo)</span><DatePicker name="hasta" defaultValue={to} /></label>
      </div>
      <Button type="submit">Buscar eventos</Button>
    </form></Card>
    {result?.ok ? <>
      <RecordTable title="Eventos de auditoría" columns={["Fecha y hora", "Operación", "Entidad", "Correlación"]} rows={result.body.items.map(item => ({
        id: item.id, cells: [dominicanDateTime(item.fechaUtc), item.operacion, item.entidad, item.correlacion],
      }))} />
      <Pager path={path} page={page} cursor={result.body.siguienteCursor} more={!Object.hasOwn(result.body, "siguienteCursor") && result.body.items.length === pageSize}
        filters={{ operacion: operation, entidad: entity, actorId: actor, desde: from, hasta: to }} />
    </> : <AlertBanner variant="error">{portalError(result)}</AlertBanner>}
  </>;
}
