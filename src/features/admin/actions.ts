"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { portalError, portalRequest } from "@/features/inspections/backend";
import type { FormResult } from "@/components/ui/action-form";
import type { Horario, Version } from "@/shared/api/contract.generated";
import { textField, timeInstant, uuid } from "@/shared/forms/portal-input";
import { adminAccess } from "./access";

const centers = "/admin/centros";
const permissions = ["usuarios.gestionar", "centros.gestionar", "reglas.gestionar", "auditoria.consultar"] as const;
const roleSchema = z.enum(["Ciudadano", "Inspector", "Administrador"]);
const invalid = { message: "Revisa los datos del formulario." };

export async function saveCenter(id: string | null, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await adminAccess("centros.gestionar", id ? { center: id } : { global: true })) return invalid;
  const parsed = z.object({ nombre: textField(120), direccion: textField(300) }).safeParse(Object.fromEntries(form));
  if (!parsed.success || (id && !uuid.safeParse(id).success)) return invalid;
  const body = { ...parsed.data, activo: form.get("activo") === "on" };
  const result = id ? await portalRequest("PATCH /api/centros/{id}", { params: { id }, body })
    : await portalRequest("POST /api/centros", { body });
  if (!result?.ok) return { message: result?.error?.codigo === "CENTRO_CON_COMPROMISOS"
    ? "El centro tiene citas o retenciones vigentes." : portalError(result) };
  redirect(centers + "/" + result.body.id + "?guardado=1");
}

export async function saveRamp(center: string, ramp: string | null, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await adminAccess("centros.gestionar", { center })) return invalid;
  const name = textField(80).safeParse(form.get("nombre"));
  if (!name.success || !uuid.safeParse(center).success || (ramp && !uuid.safeParse(ramp).success)) return invalid;
  const body = { nombre: name.data, activa: form.get("activa") === "on" };
  const result = ramp ? await portalRequest("PATCH /api/centros/{id}/rampas/{rampaId}", { params: { id: center, rampaId: ramp }, body })
    : await portalRequest("POST /api/centros/{id}/rampas", { params: { id: center }, body });
  if (!result?.ok) return { message: result?.error?.codigo === "RAMPA_CON_COMPROMISOS"
    ? "La rampa tiene citas o retenciones vigentes." : portalError(result) };
  redirect(centers + "/" + center + "?guardado=1");
}

const minute = (min: number, max: number) => z.string().regex(/^\d{1,4}$/).transform(Number).pipe(z.number().min(min).max(max).multipleOf(30));
export async function saveSchedule(center: string, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await adminAccess("centros.gestionar", { center }) || !uuid.safeParse(center).success) return invalid;
  const horarios: Horario[] = [];
  for (let dia = 0; dia < 7; dia++) {
    const from = form.get("abre-" + dia);
    const to = form.get("cierra-" + dia);
    if (from === "" && to === "") continue;
    const opens = minute(0, 1410).safeParse(from);
    const closes = minute(30, 1440).safeParse(to);
    if (!opens.success || !closes.success || opens.data >= closes.data) return { message: "Cada día necesita apertura y cierre válidos, en múltiplos de 30 minutos." };
    horarios.push({ dia, aperturaMinutos: opens.data, cierreMinutos: closes.data });
  }
  const result = await portalRequest("PUT /api/centros/{id}/horarios", { params: { id: center }, body: { horarios } });
  if (!result?.ok) return { message: result?.error?.codigo === "HORARIO_CON_COMPROMISOS"
    ? "Los horarios propuestos chocan con citas o retenciones vigentes." : portalError(result) };
  redirect(centers + "/" + center + "?guardado=1");
}

export async function updateAccess(id: string, version: Version | undefined, _state: FormResult, form: FormData): Promise<FormResult> {
  const admin = await adminAccess("usuarios.gestionar");
  const role = roleSchema.safeParse(form.get("rol"));
  const grants = z.array(z.enum(permissions)).safeParse(form.getAll("permiso"));
  const center = form.get("centroId") || admin?.centroId || null;
  if (!admin || id === admin.id || !role.success || !grants.success || !uuid.safeParse(id).success
    || (center !== null && !uuid.safeParse(center).success) || (role.data === "Inspector" && !center)) return invalid;
  const result = await portalRequest("PATCH /api/usuarios/{id}/acceso", { params: { id },
    body: { rol: role.data, permisos: role.data === "Administrador" ? grants.data : [],
      centroId: center as string | null, activo: form.get("activo") === "on", version },
  });
  if (!result?.ok) return { message: result?.error?.codigo === "ASIGNACIONES_PENDIENTES"
    ? "Resuelve las citas asignadas antes de cambiar el acceso." : portalError(result) };
  redirect("/admin/usuarios?guardado=1");
}

export async function assignInspector(id: string, _state: FormResult, form: FormData): Promise<FormResult> {
  if (!await adminAccess("centros.gestionar")) return invalid;
  const inspector = uuid.safeParse(form.get("inspectorId"));
  if (!inspector.success || !uuid.safeParse(id).success) return invalid;
  const result = await portalRequest("PUT /api/citas/{id}/inspector", { params: { id }, body: { inspectorId: inspector.data } });
  if (!result?.ok) return { message: portalError(result) };
  redirect("/admin/citas?asignada=1");
}

export async function createInspectionRule(_state: FormResult, form: FormData): Promise<FormResult> {
  if (!await adminAccess("reglas.gestionar", { global: true })) return invalid;
  const m = z.string().regex(/^\d{1,10}$/).transform(Number).pipe(z.number().max(2147483647)).safeParse(form.get("m"));
  const raw = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).safeParse(form.get("vigencia"));
  const instant = raw.success && timeInstant.safeParse(raw.data + ":00-04:00");
  if (!m.success || !instant || !instant.success) return invalid;
  const result = await portalRequest("POST /api/configuracion/reglas-inspeccion", { body: { m: m.data, vigenciaUtc: new Date(instant.data).toISOString() } });
  if (!result?.ok) return { message: portalError(result) };
  redirect("/admin/reglas?guardado=1");
}
