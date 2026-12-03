"use client";

import { useState } from "react";
import type { CatalogoItem, Inspeccion, Vehiculo } from "@/shared/api/contract.generated";
import { InspectionEditor } from "./editor";
import { VehicleValidation } from "./vehicle-validation";

export function InspectionWorkspace({ initial, categories, subcategories, vehicle, vehicleUnavailable }: {
  initial: Inspeccion;
  categories: CatalogoItem[];
  subcategories: CatalogoItem[];
  vehicle: Vehiculo | null;
  vehicleUnavailable: boolean;
}) {
  const isClosed = initial.estado === "CERRADA";
  const [validated, setValidated] = useState(isClosed);

  return <>
    {!isClosed && <VehicleValidation vehicle={vehicle} unavailable={vehicleUnavailable} onValidated={() => setValidated(true)} />}
    {validated && <InspectionEditor key={initial.id + ":" + initial.version} initial={initial}
      categories={categories} subcategories={subcategories} />}
  </>;
}
