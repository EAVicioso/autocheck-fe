"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import type { FormResult } from "@/components/ui/action-form";
import type { Version } from "@/shared/api/contract.generated";
import { optionalText, textField, uuid } from "@/shared/forms/portal-input";

const vehicleFields = z.object({
  matricula: textField(20).pipe(z.string().regex(/^[a-z0-9-]+$/i)),
  vin: z.string().trim().regex(/^[a-hj-npr-z0-9]{17}$/i),
  anio: z.string().regex(/^\d{4}$/).transform(Number).pipe(z.number().int().min(1900).max(2100)),
  modeloId: uuid, colorId: uuid,
});
const profileFields = z.object({ nombre: textField(120), celular: optionalText(30) });

export async function saveProfile(version: Version | undefined, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await requireRole("Ciudadano")) return { message: "No se pudo validar la sesión." };
  const parsed = profileFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Revisa el nombre y el número de contacto." };
  const result = await portalRequest("PATCH /api/usuarios/me", { body: { ...parsed.data, version } });
  if (!result?.ok) return { message: portalError(result) };
  redirect("/ciudadano/perfil?guardado=1");
}

export async function saveVehicle(id: string | null, version: Version | undefined, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await requireRole("Ciudadano")) return { message: "No se pudo validar la sesión." };
  const parsed = vehicleFields.safeParse(Object.fromEntries(form));
  if (!parsed.success || (id && !uuid.safeParse(id).success)) {
    return { message: "Revisa matrícula, VIN de 17 caracteres, año, modelo y color." };
  }
  const body = parsed.data;
  const result = id
    ? await portalRequest("PATCH /api/vehiculos/{id}", { params: { id }, body: { ...body, version } })
    : await portalRequest("POST /api/vehiculos", { body });
  if (!result?.ok) return { message: result?.error?.codigo === "REGISTRO_DUPLICADO"
    ? "Ya existe un vehículo con esa matrícula o VIN." : portalError(result) };
  redirect("/ciudadano/vehiculos/" + result.body.id + "?guardado=1");
}
