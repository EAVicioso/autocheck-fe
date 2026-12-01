import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { ActionLink, Button, Checkbox, Input, LabeledControl, Select } from "@/components/ui/controls";
import { AlertBanner, EmptyState } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/layout";
import { Pager, RecordTable } from "@/components/ui/records";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import { dominicanDateTime } from "@/shared/dates/dominican";
import { pageIndex, pageSize, uuid } from "@/shared/forms/portal-input";
import type { Centro, Permiso, Rol, Usuario } from "@/shared/api/contract.generated";
import { AdminForm } from "./forms";
import { adminAccess } from "./access";
import { assignInspector, saveRule, updateAccess } from "./actions";

type Search = Record<string, string | string[] | undefined>;
const roles: Rol[] = ["Ciudadano", "Inspector", "Administrador"];
const fixedPermissions: Permiso[] = ["usuarios.gestionar", "centros.gestionar", "reglas.gestionar", "auditoria.consultar"];

function UserEditor({ user, centers, scope, permissions, allowedRoles }: {
  user: Usuario; centers: Centro[]; scope: string | null; permissions: Permiso[]; allowedRoles: Rol[];
}) {
  return <ActionForm action={updateAccess.bind(null, user.id, user.version)} submit="Guardar acceso">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1"><span>Rol</span><Select name="rol" defaultValue={user.rol}>
        {allowedRoles.filter(role => !scope || role !== "Administrador").map(role => <option key={role}>{role}</option>)}
      </Select></label>
      <label className="space-y-1"><span>Centro</span><Select name="centroId" defaultValue={scope ?? user.centroId ?? ""}>
        {!scope && <option value="">Sin centro</option>}
        {user.centroId && !centers.some(center => center.id === user.centroId) && (
          <option value={user.centroId}>Centro actual</option>
        )}
        {centers.filter(center => !scope || center.id === scope).map(center => <option key={center.id} value={center.id}>{center.nombre}</option>)}
      </Select></label>
    </div>
    {!scope && <fieldset className="rounded-control bg-brand-tint/30 p-3">
      <legend className="font-semibold">Permisos del administrador</legend>
      {permissions.map(perm => <Checkbox key={perm} name="permiso" value={perm} defaultChecked={user.permisos.includes(perm)} label={perm} />)}
    </fieldset>}
    <Checkbox name="activo" label="Cuenta activa" defaultChecked={user.activo} />
  </ActionForm>;
}

export async function Users({ search }: { search: Search }) {
  const admin = await adminAccess("usuarios.gestionar");
  if (!admin) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const page = pageIndex(search.pagina);
  const role = roles.find(value => value === search.rol);
  const active = search.activo === "true" ? true : search.activo === "false" ? false : undefined;
  const [users, centers, roleCatalog, permissionCatalog] = await Promise.all([
    portalRequest("GET /api/usuarios", { query: { rol: role, activo: active, pagina: page, tamano: pageSize } }),
    portalRequest("GET /api/centros", { query: { tamano: pageSize } }),
    portalRequest("GET /api/roles", {}), portalRequest("GET /api/permisos", {}),
  ]);
  return <>
    <PageHeader title="Usuarios y roles" description="Administra el acceso y el alcance de las cuentas de AutoCheck." />
    {search.guardado === "1" && <AlertBanner>Acceso actualizado.</AlertBanner>}
    <Card><form action="/admin/usuarios" className="flex flex-wrap items-end gap-4">
      <label><span>Filtrar por rol</span><Select name="rol" defaultValue={role ?? ""}><option value="">Todos</option>{roles.map(value => <option key={value}>{value}</option>)}</Select></label>
      <label><span>Estado</span><Select name="activo" defaultValue={active === undefined ? "" : String(active)}>
        <option value="">Todos</option><option value="true">Activa</option><option value="false">Inactiva</option>
      </Select></label>
      <Button type="submit">Filtrar</Button>
    </form></Card>
    {users?.ok ? <>
      {users.body.items.length ? <div className="space-y-3">{users.body.items.map(user => <Card key={user.id} className="p-4">
        <details>
          <summary className="cursor-pointer"><span className="font-semibold">{user.nombre}</span> · {user.rol} · {user.activo ? "Activa" : "Inactiva"}</summary>
          <div className="space-y-3 pt-3">
            <p className="text-sm text-muted">{user.correo}</p>
            <Link className="underline" href={"/admin/usuarios/" + user.id}>Ver acceso detallado</Link>
            {user.id === admin.id ? <p>Otro administrador puede gestionar tu acceso.</p> : <UserEditor user={user}
              centers={centers?.ok ? centers.body.items : []} scope={admin.centroId}
              permissions={permissionCatalog?.ok ? permissionCatalog.body.items.map(item => item.codigo) : fixedPermissions}
              allowedRoles={roleCatalog?.ok ? roleCatalog.body.items.map(item => item.codigo) : roles} />}
          </div>
        </details>
      </Card>)}</div> : <EmptyState message="No hay usuarios para estos filtros." />}
      <Pager path="/admin/usuarios" page={page} more={users.body.items.length === pageSize} filters={{ rol: role, activo: active === undefined ? undefined : String(active) }} />
    </> : <AlertBanner variant="error">{portalError(users)}</AlertBanner>}
  </>;
}

export async function Assignments({ search }: { search: Search }) {
  const admin = await adminAccess("centros.gestionar");
  if (!admin) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const page = pageIndex(search.pagina);
  const canListUsers = admin.permisos.includes("usuarios.gestionar");
  const [appointments, inspectors] = await Promise.all([
    portalRequest("GET /api/citas", { query: { estado: "CONFIRMADA", pagina: page, tamano: pageSize } }),
    canListUsers ? portalRequest("GET /api/usuarios", { query: { rol: "Inspector", activo: true, tamano: pageSize } }) : null,
  ]);
  return <>
    <PageHeader title="Asignación de citas" description="Selecciona un inspector activo del mismo centro de la cita." />
    {search.asignada === "1" && <AlertBanner>Inspector asignado.</AlertBanner>}
    {appointments?.ok ? <>
      {appointments.body.items.length ? <div className="grid items-start gap-4 lg:grid-cols-2">
        {appointments.body.items.map(cita => {
          const options = inspectors?.ok ? inspectors.body.items.filter(person => person.centroId === cita.centroId) : [];
          return <Card key={cita.id} className="space-y-3">
            <h2 className="text-lg font-semibold">{dominicanDateTime(cita.inicioUtc)}</h2>
            <p className="text-sm text-muted">Referencia {cita.id}</p>
            <p>{cita.inspectorId ? "Inspector asignado" : "Pendiente de asignación"}</p>
            <ActionForm action={assignInspector.bind(null, cita.id)} submit="Asignar inspector">
              <label className="block space-y-1"><span>{options.length ? "Inspector" : "Identificador del inspector"}</span>
                {options.length ? <Select name="inspectorId" defaultValue={options.some(item => item.id === cita.inspectorId) ? cita.inspectorId! : ""} required>
                  <option value="">Selecciona un inspector</option>{options.map(item => <option value={item.id} key={item.id}>{item.nombre}</option>)}
                </Select> : <Input name="inspectorId" defaultValue={cita.inspectorId ?? ""} required maxLength={36} />}
              </label>
            </ActionForm>
          </Card>;
        })}
      </div> : <EmptyState message="No hay citas confirmadas para asignar." />}
      <Pager path="/admin/citas" page={page} more={appointments.body.items.length === pageSize} />
    </> : <AlertBanner variant="error">{portalError(appointments)}</AlertBanner>}
  </>;
}

export async function InspectionRules({ search }: { search: Search }) {
  if (!await adminAccess("reglas.gestionar", { global: true })) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const page = pageIndex(search.pagina);
  const result = await portalRequest("GET /api/configuracion/reglas-inspeccion", { query: { pagina: page, tamano: pageSize } });
  return <>
    <PageHeader title="Reglas de inspección" description="Las nuevas versiones se aplican desde la vigencia indicada." />
    {search.guardado === "1" && <AlertBanner>Regla guardada.</AlertBanner>}
    <Card className="space-y-4">
      <h2 className="text-lg font-semibold">Crear nueva versión</h2>
      <AdminForm action={saveRule} label="Crear versión">
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span>Límite de defectos leves (M)</span><Input name="m" type="number" min={0} max={2147483647} required /></label>
          <label><span>Vigencia (Santo Domingo)</span><Input name="vigencia" type="datetime-local" required /></label>
        </div>
      </AdminForm>
    </Card>
    {result?.ok ? <>
      <RecordTable title="Versiones de reglas" columns={["Versión", "Límite de leves", "Vigencia"]} rows={result.body.items.map(rule => ({
        id: rule.id, cells: [rule.version, rule.m, dominicanDateTime(rule.vigenciaUtc)],
      }))} />
      <Pager path="/admin/reglas" page={page} more={result.body.items.length === pageSize} />
    </> : <AlertBanner variant="error">{portalError(result)}</AlertBanner>}
  </>;
}

export async function VehicleLookup({ search, role }: { search: Search; role: "Administrador" | "Inspector" }) {
  if (!await requireRole(role)) return <AlertBanner variant="error">Sesión no disponible.</AlertBanner>;
  const ref = uuid.safeParse(search.referencia);
  const byAppointment = search.tipo === "cita";
  const appointment = ref.success && byAppointment ? await portalRequest("GET /api/citas/{id}", { params: { id: ref.data } }) : null;
  const id = ref.success ? byAppointment ? appointment?.ok ? appointment.body.vehiculoId : undefined : ref.data : undefined;
  const result = id ? await portalRequest("GET /api/vehiculos/{id}", { params: { id } }) : null;
  const history = result?.ok && id ? await portalRequest("GET /api/vehiculos/{id}/historial", { params: { id }, query: { tamano: pageSize } }) : null;
  return <>
    <PageHeader title="Buscar vehículo" description="Consulta vehículos vinculados a citas dentro de tu alcance." />
    <Card><form action={role === "Administrador" ? "/admin/vehiculos" : "/inspector/vehiculos"} className="flex flex-wrap items-end gap-4">
      <LabeledControl label="Buscar por"><Select name="tipo" defaultValue={byAppointment ? "cita" : "vehiculo"}>
        <option value="vehiculo">ID de vehículo</option><option value="cita">Referencia de cita</option>
      </Select></LabeledControl>
      <LabeledControl label="Identificador"><Input name="referencia" defaultValue={ref.success ? ref.data : ""} maxLength={36} required /></LabeledControl>
      <Button type="submit">Buscar vehículo</Button>
    </form></Card>
    {search.referencia && !ref.success && <AlertBanner variant="error">Introduce un identificador UUID válido.</AlertBanner>}
    {(appointment && !appointment.ok || id && !result?.ok) && <AlertBanner variant="error">{portalError(appointment && !appointment.ok ? appointment : result?.ok ? null : result)}</AlertBanner>}
    {result?.ok && <Card className="space-y-3">
      <h2 className="text-xl font-semibold">{result.body.matricula}</h2>
      <p>VIN {result.body.vin} · Año {result.body.anio}</p>
    </Card>}
    {history?.ok && <RecordTable title="Historial autorizado" columns={["Cierre", "Resultado", "Reglas", "Detalle"]} rows={history.body.items.map(entry => ({
      id: entry.id, cells: [entry.cierreUtc ? dominicanDateTime(entry.cierreUtc) : "No disponible", entry.resultado ?? "No disponible", entry.versionReglas,
        role === "Inspector" ? <Link key="link" href={"/inspector/inspecciones/" + entry.id}>Ver inspección</Link> : entry.id],
    }))} />}
    {history && !history.ok && <AlertBanner variant="error">{portalError(history)}</AlertBanner>}
    <ActionLink secondary href={role === "Administrador" ? "/admin" : "/inspector"}>Volver al panel</ActionLink>
  </>;
}
