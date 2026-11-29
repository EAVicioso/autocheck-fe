"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/features/identity/guards";
import { portalError, portalRequest } from "@/features/inspections/backend";
import type { FormResult } from "@/components/ui/action-form";
import { textField, timeInstant, uuid } from "@/shared/forms/portal-input";

const booking = z.object({
  vehiculoId: uuid, centroId: uuid, rampaId: uuid, inicioUtc: timeInstant,
  inspeccionAnteriorId: uuid.optional(), escenario: z.enum(["APROBADO", "RECHAZADO", "ERROR"]),
});

export async function startPayment(selection: Omit<z.infer<typeof booking>, "escenario">, key: string, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await requireRole("Ciudadano")) return { message: "No se pudo validar la sesión." };
  const body = booking.safeParse({ ...selection, escenario: form.get("escenario") });
  if (!body.success || !uuid.safeParse(key).success) return { message: "Revisa los datos de la cita." };
  const result = await portalRequest("POST /api/pagos/intentos", { body: body.data, headers: { "Idempotency-Key": key + ":" + body.data.escenario } });
  if (!result?.ok) return { message: result?.error?.codigo === "BLOQUE_NO_DISPONIBLE"
    ? "Este horario ya no está disponible. Vuelve a la selección de horarios." : portalError(result) };
  redirect("/ciudadano/pagos/" + result.body.intentoId);
}

export async function abandonPayment(id: string): Promise<FormResult> {
  if (!await requireRole("Ciudadano")) return { message: "No se pudo validar la sesión." };
  if (!uuid.safeParse(id).success) return { message: "Retención inválida." };
  const result = await portalRequest("DELETE /api/citas/retenciones/{id}", { params: { id } });
  if (!result?.ok) return { message: portalError(result) };
  redirect("/ciudadano/citas?retencion=liberada");
}

export async function cancelAppointment(id: string, key: string, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await requireRole("Ciudadano")) return { message: "No se pudo validar la sesión." };
  const reason = textField(300).safeParse(form.get("motivo"));
  if (!reason.success || !uuid.safeParse(id).success || !uuid.safeParse(key).success) return { message: "Indica un motivo de cancelación." };
  const result = await portalRequest("POST /api/citas/{id}/cancelacion", {
    params: { id }, headers: { "Idempotency-Key": key }, body: { motivo: reason.data },
  });
  if (!result?.ok) return { message: portalError(result) };
  redirect("/ciudadano/citas/" + id + "?cancelada=1");
}
