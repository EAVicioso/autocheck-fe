import { Clock3 } from "lucide-react";
import { ActionLink } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/layout";

export default function Page() {
  return <div className="space-y-4">
    <span className="grid size-12 place-items-center rounded-full bg-brand-tint"><Clock3 aria-hidden /></span>
    <PageHeader title="Sesión expirada" description="Tu sesión terminó. Vuelve a iniciar sesión para continuar." />
    <div className="flex flex-wrap gap-3"><ActionLink href="/login">Volver a iniciar sesión</ActionLink>
      <ActionLink secondary href="/">Ir al inicio</ActionLink></div>
  </div>;
}
