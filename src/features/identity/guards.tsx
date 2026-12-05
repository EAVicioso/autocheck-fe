import "server-only";
import { Suspense, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import type { Rol } from "@/shared/api/contract.generated";
import { AppShell, PageHeader, Topbar } from "@/components/ui/layout";
import { AlertBanner, LoadingSkeleton } from "@/components/ui/feedback";
import { hasAdminAccess, sectionAccess } from "@/core/access";
import { PortalNav } from "./portal-nav";
import { readServerProfile } from "./session-server";
import { SessionControls } from "./session-controls";

export async function requireRole(role: Rol) {
  const session = await readServerProfile();
  if (session.state === "renew") redirect("/login?renovar=1");
  if (session.state === "anonymous") {
    if ("result" in session && session.result?.error?.codigo === "SESION_EXPIRADA") redirect("/sesion-expirada");
    redirect("/login");
  }
  if (session.state === "denied") notFound();
  if (session.state === "active" && session.perfil.rol !== role) notFound();
  return session.state === "active" ? session.perfil : null;
}

async function RoleLayout({ role, children }: { role: Rol; children: ReactNode }) {
  const profile = await requireRole(role);
  if (!profile) return <AlertBanner variant="error">No se pudo validar la sesión.</AlertBanner>;
  const items = role === "Ciudadano" ? [
    { label: "Panel ciudadano", href: "/ciudadano" },
    { label: "Mis vehículos", href: "/ciudadano/vehiculos" },
    { label: "Mis citas", href: "/ciudadano/citas" },
    { label: "Historial de inspecciones", href: "/ciudadano/historial" },
    { label: "Mis certificados", href: "/ciudadano/certificados" },
    { label: "Mi perfil", href: "/ciudadano/perfil" },
    { label: "Soporte", href: "/ciudadano/soporte" },
  ] : role === "Inspector" ? [
    { label: "Mesa de inspección", href: "/inspector" },
    { label: "Buscar vehículo", href: "/inspector/vehiculos" },
  ] : [
    { label: "Panel operativo", href: "/admin" },
    ...hasAdminAccess(profile, sectionAccess.centers) ? [
      { label: "Centros y rampas", href: "/admin/centros" },
      { label: "Asignar citas", href: "/admin/citas" },
    ] : [],
    ...hasAdminAccess(profile, sectionAccess.users) ? [{ label: "Usuarios y roles", href: "/admin/usuarios" }] : [],
    { label: "Buscar vehículo", href: "/admin/vehiculos" },
    ...hasAdminAccess(profile, sectionAccess.reports) ? [{ label: "Reportes y alertas", href: "/admin/reportes" }] : [],
    ...hasAdminAccess(profile, sectionAccess.audit) ? [{ label: "Auditoría", href: "/admin/auditoria" }] : [],
    ...hasAdminAccess(profile, sectionAccess.rules)
      ? [{ label: "Reglas de inspección", href: "/admin/reglas" }] : [],
  ];
  return (
    <AppShell sidebar={<PortalNav items={items} />}
      topbar={<Topbar actions={<SessionControls profile={profile} />}><span className="text-xl font-bold">AutoCheck</span> <span className="text-sm text-muted">ITV Dominicana</span></Topbar>}>
      {children}
    </AppShell>
  );
}

export function ProtectedLayout({ role, children }: { role: Rol; children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingSkeleton label="Validando sesión…" />}>
      <RoleLayout role={role}>{children}</RoleLayout>
    </Suspense>
  );
}

async function RolePage({ role, title }: { role: Rol; title: string }) {
  const profile = await requireRole(role);
  return profile ? <PageHeader title={title} /> : null;
}

export function ProtectedPage({ role, title }: { role: Rol; title: string }) {
  return <Suspense><RolePage role={role} title={title} /></Suspense>;
}
