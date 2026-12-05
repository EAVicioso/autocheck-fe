import Link from "next/link";
import { CalendarDays, CarFront, ClipboardCheck, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import { ActionLink } from "@/components/ui/controls";
import { AlertBanner, EmptyState } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/layout";
import { Pager, RecordTable } from "@/components/ui/records";
import { dominicanDateTime, dominicanDay } from "@/shared/dates/dominican";
import { pageIndex, pageSize, uuid } from "@/shared/forms/portal-input";
import type { CatalogoItem, CatalogoTipo } from "@/shared/api/contract.generated";
import { saveProfile } from "./profile-action";
import { ProfileForm } from "./profile-form";

const vehiclePath = "/ciudadano/vehiculos";
const profilePath = "/ciudadano/perfil";
export const appointmentLabels = {
  CONFIRMADA: "Confirmada", CANCELADA: "Cancelada", EN_INSPECCION: "En inspección", COMPLETADA: "Completada",
};

export async function CitizenDashboard() {
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const [profile, vehicles, upcoming, recent] = await Promise.all([
    portalRequest("GET /api/usuarios/me", {}),
    portalRequest("GET /api/vehiculos", { query: { pagina: 1, tamano: 3 } }),
    portalRequest("GET /api/citas", { query: { pagina: 1, tamano: 3, estado: "CONFIRMADA", desde: dominicanDay() } }),
    portalRequest("GET /api/citas", { query: { pagina: 1, tamano: 5 } }),
  ]);
  return <>
    <Card className="flex flex-wrap items-center justify-between gap-4 border-brand-tint bg-brand-tint/35">
      <PageHeader title="Área ciudadana" description={profile?.ok ? "Bienvenido, " + profile.body.nombre + "." : "Consulta tus vehículos e inspecciones."} />
      <ActionLink href="/ciudadano/citas/nueva"><CalendarDays className="size-5" aria-hidden /> Agendar inspección</ActionLink>
    </Card>
    <div className="grid items-start gap-4 xl:grid-cols-3">
      <div className="space-y-4 xl:col-span-2">
        <Card className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><CarFront aria-hidden /> Mis vehículos</h2>
          {vehicles?.ok ? vehicles.body.items.length ? <ul className="grid gap-4 sm:grid-cols-3">{vehicles.body.items.map(vehicle =>
            <li key={vehicle.id} className="rounded-control bg-brand-tint/40 p-3"><Link href={vehiclePath + "/" + vehicle.id} className="font-semibold">{vehicle.matricula}</Link><p className="text-sm text-muted">Año {vehicle.anio}</p></li>)}</ul>
            : <EmptyState message="Todavía no tienes vehículos registrados." /> : <AlertBanner variant="error">{portalError(vehicles)}</AlertBanner>}
          <Link href={vehiclePath}>Administrar vehículos</Link>
        </Card>
        {recent?.ok ? <RecordTable title="Actividad reciente" columns={["Fecha", "Estado", "Cita"]} rows={recent.body.items.map(cita => ({
          id: cita.id, cells: [dominicanDateTime(cita.inicioUtc), appointmentLabels[cita.estado],
            <Link key="detalle" href={"/ciudadano/citas/" + cita.id}>Ver cita</Link>],
        }))} /> : <AlertBanner variant="error">{portalError(recent)}</AlertBanner>}
      </div>
      <div className="space-y-4">
        <Card className="space-y-3 border-s-4 border-s-brand-accent">
          <h2 className="text-lg font-semibold">Próximas citas</h2>
          {upcoming?.ok ? upcoming.body.items.length ? <ul className="space-y-2">{upcoming.body.items.map(cita =>
            <li key={cita.id}><Link href={"/ciudadano/citas/" + cita.id}>{dominicanDateTime(cita.inicioUtc)}</Link></li>)}</ul> : <EmptyState message="No tienes citas confirmadas." />
            : <AlertBanner variant="error">{portalError(upcoming)}</AlertBanner>}
          <Link href="/ciudadano/citas">Consultar citas</Link>
        </Card>
        <Card className="grid gap-3">
          <h2 className="text-lg font-semibold">Accesos rápidos</h2>
          <ActionLink secondary href="/ciudadano/historial"><ClipboardCheck className="size-5" aria-hidden /> Historial vehicular</ActionLink>
          <ActionLink secondary href={profilePath}><UserRound className="size-5" aria-hidden /> Mi perfil</ActionLink>
        </Card>
      </div>
    </div>
  </>;
}

export async function ProfileScreen({ edit = false, saved = false }: { edit?: boolean; saved?: boolean }) {
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const result = await portalRequest("GET /api/usuarios/me", {});
  if (!result?.ok) return <AlertBanner variant="error">{portalError(result)}</AlertBanner>;
  const user = result.body;
  return <>
    <PageHeader title={edit ? "Editar perfil" : "Mi perfil"} description="Información personal y seguridad de tu cuenta." />
    {saved && <AlertBanner>Perfil actualizado.</AlertBanner>}
    <Card className="max-w-2xl space-y-5">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-tint"><UserRound aria-hidden /></span>
        <div className="min-w-0"><h2 className="wrap-anywhere text-xl font-semibold">{user.nombre}</h2><p className="text-sm text-muted">{user.rol}</p></div>
      </div>
      {edit ? <>
        <ProfileForm save={saveProfile.bind(null, user.version)} values={{ nombre: user.nombre, celular: user.celular }} />
        <ActionLink secondary href={profilePath}>Volver al perfil</ActionLink>
      </> : <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="text-sm text-muted">Correo electrónico</dt><dd className="wrap-anywhere">{user.correo}</dd></div>
        <div><dt className="text-sm text-muted">Cédula</dt><dd>{user.cedula ?? "Sin registrar"}</dd></div>
        <div><dt className="text-sm text-muted">Celular</dt><dd>{user.celular || "Sin registrar"}</dd></div>
      </dl>}
      {!edit && <div className="flex flex-wrap gap-3"><ActionLink href={profilePath + "/editar"}>Editar perfil</ActionLink>
        <ActionLink secondary href="/recuperacion">Restablecer contraseña por correo</ActionLink></div>}
    </Card>
  </>;
}

export async function VehicleList({ search }: { search: Record<string, string | string[] | undefined> }) {
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const page = pageIndex(search.pagina);
  const result = await portalRequest("GET /api/vehiculos", { query: { pagina: page, tamano: pageSize } });
  return <>
    <PageHeader title="Mis vehículos" description="Consulta los datos y el historial de tus vehículos." actions={<ActionLink href={vehiclePath + "/nuevo"}>Registrar vehículo</ActionLink>} />
    {result?.ok ? <>
      <RecordTable title="Vehículos registrados" columns={["Matrícula", "VIN", "Año", "Acciones"]} rows={result.body.items.map(vehicle => ({
        id: vehicle.id, cells: [vehicle.matricula, vehicle.vin, vehicle.anio, <Link key="ver" href={vehiclePath + "/" + vehicle.id}>Ver vehículo</Link>],
      }))} />
      <Pager path={vehiclePath} page={page} more={result.body.items.length === pageSize} />
    </> : <AlertBanner variant="error">{portalError(result)}</AlertBanner>}
  </>;
}

async function catalog(tipo: CatalogoTipo): Promise<CatalogoItem[] | null> {
  const items: CatalogoItem[] = [];
  for (let pagina = 1; pagina <= 500000; pagina++) {
    const result = await portalRequest("GET /api/catalogos/{tipo}", { params: { tipo }, query: { pagina, tamano: pageSize } });
    if (!result?.ok) return null;
    items.push(...result.body.items);
    if (result.body.items.length < pageSize) return items;
  }
  return items;
}

export async function VehicleScreen({ id, saved = false }: { id: string; saved?: boolean }) {
  if (!uuid.safeParse(id).success) notFound();
  if (!await requireRole("Ciudadano")) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const [models, colors, detail] = await Promise.all([
    catalog("modelos"), catalog("colores"),
    portalRequest("GET /api/vehiculos/{id}", { params: { id } }),
  ]);
  if (!detail?.ok) return <AlertBanner variant="error">{portalError(detail)}</AlertBanner>;
  const vehicle = detail.body;
  return <>
    <Link href={vehiclePath}>Volver a mis vehículos</Link>
    <PageHeader title={vehicle.matricula} />
    {saved && <AlertBanner>Vehículo guardado.</AlertBanner>}
    <Card className="max-w-3xl space-y-4">
          <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">VIN</dt><dd>{vehicle.vin}</dd></div>
          <div><dt className="text-sm text-muted">Año</dt><dd>{vehicle.anio}</dd></div>
          <div><dt className="text-sm text-muted">Modelo</dt><dd>{models?.find(item => item.id === vehicle.modeloId)?.nombre ?? "No disponible"}</dd></div>
          <div><dt className="text-sm text-muted">Color</dt><dd>{colors?.find(item => item.id === vehicle.colorId)?.nombre ?? "No disponible"}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-3">
          <ActionLink href={vehiclePath + "/" + id + "/editar"}>Editar vehículo</ActionLink>
          <ActionLink secondary href={"/ciudadano/historial/" + id}>Ver historial</ActionLink>
          <ActionLink secondary href={{ pathname: "/ciudadano/citas/nueva", query: { vehiculo: id } }}>Agendar inspección</ActionLink>
        </div>
    </Card>
  </>;
}
