"use client";

import { useState } from "react";
import type { Vehiculo } from "@/shared/api/contract.generated";
import { Button, Checkbox } from "@/components/ui/controls";
import { AlertBanner } from "@/components/ui/feedback";
import { Card } from "@/components/ui/layout";

/** CU-05 validation step. The acknowledgement is local UX only; the API remains authoritative. */
export function VehicleValidation({ vehicle, unavailable = false, onValidated }: {
  vehicle: Vehiculo | null; unavailable?: boolean; onValidated?: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [continued, setContinued] = useState(false);

  if (unavailable) return <AlertBanner variant="error">No se pudo cargar la información del vehículo. Reintenta la inspección.</AlertBanner>;
  if (!vehicle) return null;

  return <Card className="space-y-4" aria-labelledby="vehicle-validation-title">
    <div>
      <p className="text-sm font-semibold text-brand-primary">Paso 1 · Validación del vehículo</p>
      <h2 id="vehicle-validation-title" className="text-xl font-semibold">Confirma los datos antes de registrar defectos</h2>
      <p className="text-sm text-muted">Los datos mostrados provienen del backend y están vinculados a la cita asignada.</p>
    </div>
    <dl className="grid gap-4 sm:grid-cols-2">
      <div><dt className="text-sm text-muted">Matrícula</dt><dd className="font-semibold">{vehicle.matricula}</dd></div>
      <div><dt className="text-sm text-muted">VIN</dt><dd className="break-all font-semibold">{vehicle.vin}</dd></div>
      <div><dt className="text-sm text-muted">Año</dt><dd>{vehicle.anio}</dd></div>
      <div><dt className="text-sm text-muted">Modelo</dt><dd>{vehicle.modeloId}</dd></div>
    </dl>
    {!continued && <>
      <Checkbox label="Confirmo que la matrícula y el VIN corresponden al vehículo presente." checked={confirmed}
        onChange={(event) => setConfirmed(event.currentTarget.checked)} />
      <Button size="touch" disabled={!confirmed} onClick={() => { setContinued(true); onValidated?.(); }}>Continuar al registro</Button>
    </>}
    {continued && <AlertBanner>Vehículo validado para esta sesión de inspección.</AlertBanner>}
  </Card>;
}
