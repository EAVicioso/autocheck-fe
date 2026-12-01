import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { AdminForm } from "./forms";
import { ActionLink, Button, Checkbox, Input } from "@/components/ui/controls";
import { AlertBanner, EmptyState } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/layout";
import { Pager, RecordTable } from "@/components/ui/records";
import { portalError, portalRequest } from "@/features/inspections/backend";
import { pageIndex, pageSize, uuid } from "@/shared/forms/portal-input";
import type { Centro, Rampa } from "@/shared/api/contract.generated";
import { adminAccess } from "./access";
import { saveCenter, saveRamp, saveSchedule } from "./actions";

const path = "/admin/centros";
const weekdays = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
type Search = Record<string, string | string[] | undefined>;

export async function Centers({ search }: { search: Search }) {
  const admin = await adminAccess("centros.gestionar");
  if (!admin) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  if (admin.centroId) return <CenterDetails id={admin.centroId} saved={false} />;
  const requested = uuid.safeParse(search.centro);
  if (requested.success) return <CenterDetails id={requested.data} saved={false} />;
  const page = pageIndex(search.pagina);
  const result = await portalRequest("GET /api/centros", { query: { pagina: page, tamano: pageSize } });
  return <>
    <PageHeader title="Centros de inspección" description="Administra la red de centros, las rampas y los horarios." actions={<ActionLink href={path + "/nuevo"}><Plus aria-hidden className="size-5" /> Agregar centro</ActionLink>} />
    {result?.ok ? <>
      <RecordTable title="Centros activos" columns={["Centro", "Dirección", "Estado", "Acciones"]} rows={result.body.items.map(center => ({
        id: center.id, cells: [center.nombre, center.direccion, center.activo ? "Activo" : "Inactivo",
          <Link key="view" href={path + "/" + center.id}>Ver centro</Link>],
      }))} />
      <Pager path={path} page={page} more={result.body.items.length === pageSize} />
    </> : <AlertBanner variant="error">{portalError(result)}</AlertBanner>}
    <Card><form action={path} className="flex flex-wrap items-end gap-4">
      <label className="min-w-0 grow space-y-1"><span>Identificador de un centro activo o inactivo</span><Input name="centro" required maxLength={36} /></label>
      <Button type="submit">Buscar centro</Button>
    </form>{search.centro && !requested.success && <p role="alert">Introduce un identificador UUID válido.</p>}</Card>
  </>;
}

function CenterFields({ center }: { center?: Centro }) {
  return <>
    <label className="block space-y-1"><span>Nombre del centro</span><Input name="nombre" required maxLength={120} defaultValue={center?.nombre} /></label>
    <label className="block space-y-1"><span>Dirección</span><Input name="direccion" required maxLength={300} defaultValue={center?.direccion} /></label>
    <Checkbox name="activo" label="Centro activo" defaultChecked={center?.activo ?? true} />
  </>;
}

export async function NewCenter() {
  if (!await adminAccess("centros.gestionar", { global: true })) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  return <><Link href={path}>Volver a centros</Link><PageHeader title="Nuevo centro de inspección" />
    <Card className="max-w-2xl"><AdminForm action={saveCenter.bind(null, null)} label="Crear centro"><CenterFields /></AdminForm></Card></>;
}

function RampEditor({ center, ramp }: { center: string; ramp?: Rampa }) {
  return <AdminForm action={saveRamp.bind(null, center, ramp?.id ?? null)} label={ramp ? "Guardar rampa" : "Agregar rampa"}>
    <label className="block space-y-1"><span>Nombre de rampa</span><Input name="nombre" required maxLength={80} defaultValue={ramp?.nombre} /></label>
    <Checkbox name="activa" label="Rampa activa" defaultChecked={ramp?.activa ?? true} />
  </AdminForm>;
}

export async function CenterDetails({ id, saved }: { id: string; saved: boolean }) {
  if (!uuid.safeParse(id).success) notFound();
  const admin = await adminAccess("centros.gestionar", { center: id });
  if (!admin) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const result = await portalRequest("GET /api/centros/{id}", { params: { id } });
  if (!result?.ok) return <AlertBanner variant="error">{portalError(result)}</AlertBanner>;
  const { centro, rampas, horarios } = result.body;
  return <>
    {!admin.centroId && <Link href={path}>Volver a centros</Link>}
    <Card className="flex flex-wrap items-center gap-4 border-brand-tint bg-brand-tint/35">
      <span className="grid size-14 place-items-center rounded-control bg-brand-tint"><Building2 aria-hidden /></span>
      <PageHeader title={centro.nombre} description={centro.direccion + " · " + (centro.activo ? "Activo" : "Inactivo")} />
    </Card>
    {saved && <AlertBanner>Cambios guardados.</AlertBanner>}
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Información del centro</h2>
        <p className="text-sm text-muted">{centro.id}</p>
        <AdminForm action={saveCenter.bind(null, id)} label="Guardar centro">
          <CenterFields center={centro} />
          <p className="text-sm text-muted">Desactivar el centro impide nuevas reservas. Las citas vigentes pueden bloquear el cambio.</p>
        </AdminForm>
      </Card>
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Rampas</h2>
        <p>Capacidad simultánea: {centro.activo ? rampas.filter(ramp => ramp.activa).length : 0}</p>
        {rampas.length ? rampas.map(ramp => <details key={ramp.id} className="rounded-control bg-brand-tint/30 p-3">
          <summary className="cursor-pointer font-semibold">{ramp.nombre} · {ramp.activa ? "Activa" : "Inactiva"}</summary>
          <div className="pt-4"><RampEditor center={id} ramp={ramp} /></div>
        </details>) : <EmptyState message="Este centro aún no tiene rampas." />}
        <details open={!rampas.length} className="rounded-control bg-brand-tint/30 p-3">
          <summary className="cursor-pointer font-semibold">Nueva rampa</summary><div className="pt-4"><RampEditor center={id} /></div>
        </details>
      </Card>
    </div>
    <Card className="space-y-4">
      <h2 className="text-lg font-semibold">Horario de atención</h2>
      <p className="text-sm text-muted">Minutos desde medianoche en Santo Domingo, en intervalos de 30. Deja ambos campos vacíos en los días cerrados.</p>
      <AdminForm action={saveSchedule.bind(null, id)} label="Guardar horarios">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{weekdays.map((day, index) => {
          const hours = horarios.find(value => value.dia === index);
          return <fieldset key={day} className="grid grid-cols-2 gap-2 rounded-control bg-brand-tint/30 p-3">
            <legend className="font-medium">{day}</legend>
            <label><span className="text-sm">Apertura</span><Input type="number" name={"abre-" + index} min={0} max={1410} step={30} defaultValue={hours?.aperturaMinutos} /></label>
            <label><span className="text-sm">Cierre</span><Input type="number" name={"cierra-" + index} min={30} max={1440} step={30} defaultValue={hours?.cierreMinutos} /></label>
          </fieldset>;
        })}</div>
      </AdminForm>
    </Card>
  </>;
}
