import { cn } from "./classes";

const statuses = {
  LIBRE: "text-status-approved",
  RETENIDO: "text-status-pending",
  CONFIRMADO: "text-brand-primary",
  Aprobado: "text-status-approved",
  Rechazado: "text-status-rejected",
  "Anomalía preventiva": "text-status-alert",
  Activo: "text-status-approved",
  Inactivo: "text-muted",
} as const;

export function Badge({ status }: { status: keyof typeof statuses }) {
  return <span className={cn("inline-flex max-w-full items-center rounded-control border border-current px-2 py-1 text-sm leading-5 font-semibold wrap-anywhere", statuses[status])}>
    {status}
  </span>;
}
