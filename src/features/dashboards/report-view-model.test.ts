import { expect, it } from "vitest";
import type { Alerta } from "@/shared/api/contract.generated";
import { parseReportFilters, reportFilters } from "./report-filters";
import { alertsPayload, distinctAlertWindows, percentageLabel, rejectionLabel } from "./report-view-model";

it("calcula el rechazo por cerradas y presenta el caso sin inspecciones", () => {
  expect(rejectionLabel(0, 0)).toBe("Sin datos");
  expect(rejectionLabel(10, 2)).toBe("20%");
  expect(rejectionLabel(4, 0)).toBe("0%");
  expect(percentageLabel(2000 / 21)).toBe("95.24%");
  expect(percentageLabel(100)).toBe("100%");
});

it("acepta solo ventanas completas con más de 95% de aprobación", () => {
  const id = (number: number) => "00000000-0000-4000-8000-" + String(number).padStart(12, "0");
  const window = { id: id(1), centroId: id(2), inspectorId: id(3), fecha: "2026-11-26",
    inspecciones: Array.from({ length: 21 }, (_, index) => id(100 + index)),
    desdeUtc: "2026-11-25T10:00:00Z", hastaUtc: "2026-11-26T10:00:00Z",
    aprobadas: 20, total: 21, porcentaje: 2000 / 21 };
  const accepts = (item: object) => alertsPayload.safeParse({ ultimaActualizacionUtc: null, items: [item] }).success;
  expect(accepts(window)).toBe(true);
  expect(accepts({ ...window, aprobadas: 21, porcentaje: 100 })).toBe(true);
  expect(accepts({ ...window, aprobadas: 19, porcentaje: 1900 / 21 })).toBe(false);
  expect(accepts({ ...window, inspecciones: window.inspecciones.slice(1) })).toBe(false);
  expect(accepts({ ...window, inspecciones: Array(21).fill(id(100)) })).toBe(false);
});

it("conserva días civiles inclusivos, incluida la fecha límite del rango", () => {
  expect(reportFilters.safeParse({ desde: "2026-11-26", hasta: "2026-11-26" }).success).toBe(true);
  expect(reportFilters.safeParse({ desde: "2026-11-26", hasta: "2027-11-27" }).success).toBe(true);
  expect(reportFilters.safeParse({ desde: "2026-11-26", hasta: "2027-11-28" }).success).toBe(false);
  expect(reportFilters.safeParse({ desde: "2026-11-27", hasta: "2026-11-26" }).success).toBe(false);
});

it("aplica el centro asignado antes de validar el filtro y conserva la selección del administrador global", () => {
  const assigned = "00000000-0000-4000-8000-000000000001";
  const selected = "00000000-0000-4000-8000-000000000002";
  expect(parseReportFilters({ centroId: selected }, assigned).data?.centroId).toBe(assigned);
  expect(parseReportFilters({ centroId: "incorrecto" }, assigned).data?.centroId).toBe(assigned);
  expect(parseReportFilters({ centroId: selected }, null).data?.centroId).toBe(selected);
  expect(parseReportFilters({ centroId: "incorrecto" }, null).success).toBe(false);
});

it("deduplica por ID de alerta y conserva ventanas distintas con el mismo último elemento", () => {
  const base: Alerta = {
    id: "a", inspectorId: "inspector", centroId: "centro", aprobadas: 20, total: 21, porcentaje: 2000 / 21,
    desdeUtc: "2026-11-26T03:59:59Z", hastaUtc: "2026-11-26T04:00:00Z", fecha: "2026-11-26",
    inspecciones: Array.from({ length: 21 }, (_, index) => String(index)),
  };
  const duplicate = { ...base, inspecciones: [...base.inspecciones].reverse() };
  const nextWindow = { ...base, id: "b", inspecciones: ["21", ...base.inspecciones.slice(1)] };
  const result = distinctAlertWindows([base, duplicate, nextWindow]);
  expect(result.map((window) => window.id)).toEqual(["a", "b"]);
  expect(result[0].total).toBe(21);
});
