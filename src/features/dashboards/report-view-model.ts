import { z } from "zod";
import { uuid } from "@/core/search";
import type { Alerta, Metricas } from "@/shared/api/contract.generated";

const timestamp = z.iso.datetime({ offset: true });
const checkpoint = timestamp.nullable();
const totals = z.object({
  cerradas: z.int().nonnegative(),
  aprobadas: z.int().nonnegative(),
  rechazadas: z.int().nonnegative(),
  porcentajeRechazo: z.number().min(0).max(100).nullable(),
});

export const metricsPayload = totals.extend({
  estado: z.enum(["Sin datos", "Con datos"]),
  ultimaActualizacionUtc: checkpoint,
  items: z.array(totals.extend({ dia: z.iso.date(), centroId: uuid, rampaId: uuid, inspectorId: uuid })),
}) satisfies z.ZodType<Metricas>;

const alertWindow = z.object({
  id: uuid, centroId: uuid, inspectorId: uuid, fecha: z.iso.date(),
  inspecciones: z.array(uuid).length(21).refine((ids) => new Set(ids).size === ids.length),
  desdeUtc: timestamp, hastaUtc: timestamp, aprobadas: z.union([z.literal(20), z.literal(21)]),
  total: z.literal(21), porcentaje: z.number().gt(95).max(100),
}) satisfies z.ZodType<Alerta>;

export const alertsPayload = z.object({ ultimaActualizacionUtc: checkpoint, items: z.array(alertWindow) });

const percentage = new Intl.NumberFormat("es-DO", { style: "percent", maximumFractionDigits: 2 });

export function percentageLabel(value: number) {
  return Number.isFinite(value) ? percentage.format(value / 100) : "Sin datos";
}

export function rejectionLabel(closed: number, rejected: number) {
  return closed === 0 ? "Sin datos" : percentageLabel(100 * rejected / closed);
}

export function distinctAlertWindows(alerts: readonly Alerta[]) {
  const windows = new Map<string, Alerta>();
  for (const alert of alerts) {
    if (!windows.has(alert.id)) windows.set(alert.id, alert);
  }
  return [...windows.values()];
}
