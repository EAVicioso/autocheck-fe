import { LockKeyhole } from "lucide-react";
import { ActionLink } from "@/components/ui/controls";
import { AppShell, Card, PageHeader } from "@/components/ui/layout";

export default function NotFound() {
  return <AppShell>
    <Card className="mx-auto max-w-xl space-y-5">
      <span className="grid size-12 place-items-center rounded-full bg-brand-tint"><LockKeyhole aria-hidden /></span>
      <PageHeader title="Página no disponible" description="El recurso no existe o tu cuenta no tiene acceso." />
      <div className="flex flex-wrap gap-3">
        <ActionLink href="/">Ir al inicio</ActionLink><ActionLink secondary href="/login">Acceder al portal</ActionLink>
      </div>
    </Card>
  </AppShell>;
}
