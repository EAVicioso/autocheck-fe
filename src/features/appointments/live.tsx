"use client";

import { useState } from "react";
import Link from "next/link";
import { useAvailabilityUpdates } from "@/features/availability/use-availability-updates";
import { ActionLink } from "@/components/ui/controls";
import { AlertBanner, EmptyState } from "@/components/ui/feedback";
import { dominicanDateTime } from "@/shared/dates/dominican";
import type { Bloque } from "@/shared/api/contract.generated";

export function Slots({ center, day, initial, base, ramps }: {
  center: string; day: string; initial: Bloque[]; base: string; ramps: Record<string, string>;
}) {
  const [snapshot, setSnapshot] = useState<Bloque[] | null>(null);
  const [failed, setFailed] = useState(false);
  useAvailabilityUpdates({ centroId: center, fecha: day, onSnapshot: value => {
    setSnapshot(value.bloques);
    setFailed(false);
  }, onError: () => setFailed(true) });
  const available = (snapshot ?? initial).filter(item => item.estado === "LIBRE");
  return <>
    {failed && <AlertBanner variant="error">No se pudo actualizar la disponibilidad. <Link href={base}>Volver a consultar</Link></AlertBanner>}
    {available.length ? <ul aria-label="Horarios libres" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {available.map(b => <li key={b.rampaId + b.inicioUtc}>
        <ActionLink secondary className="w-full flex-col" href={base + "&" + new URLSearchParams({ rampa: b.rampaId, inicio: b.inicioUtc })}>
          {dominicanDateTime(b.inicioUtc)}<span className="text-sm font-normal">{ramps[b.rampaId] ?? "Rampa disponible"}</span>
        </ActionLink>
      </li>)}
    </ul> : <EmptyState message="No hay horarios libres para ese día. Selecciona otra fecha." />}
  </>;
}
