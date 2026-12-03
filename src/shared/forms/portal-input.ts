import { z } from "zod";

export const uuid = z.guid().refine(value => value !== "00000000-0000-0000-0000-000000000000");
export const civilDay = z.iso.date().refine(value => !value.startsWith("0000") && value !== "9999-12-31");
export const timeInstant = z.iso.datetime({ offset: true });
export const textField = (max: number) => z.string().trim().min(1).max(max);
export const optionalText = (max: number) => z.string().trim().max(max);
export const pageSize = 20;
export function pageIndex(value: unknown) {
  const number = typeof value === "string" ? Number(value) : 1;
  return Number.isInteger(number) && number > 0 && number <= 500000 ? number : 1;
}
export function queryText(value: unknown, max: number) {
  return typeof value === "string" && value.trim().length <= max ? value.trim() || undefined : undefined;
}
