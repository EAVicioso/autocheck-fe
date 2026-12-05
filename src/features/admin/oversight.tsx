import Link from "next/link";
import { BarChart3, Building2, CalendarCheck, ShieldCheck, UsersRound } from "lucide-react";
import { AlertBanner } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/layout";
import { hasAdminAccess, sectionAccess } from "@/core/access";
import { MetricsCards } from "@/features/dashboards/dashboard";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import { dominicanDay } from "@/shared/dates/dominican";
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
  const metrics = hasAdminAccess(admin, sectionAccess.reports)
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
