import "server-only";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/identity/guards";
import type { Permiso } from "@/shared/api/contract.generated";

export async function adminAccess(permission: Permiso, options?: { global?: boolean; center?: string }) {
  const profile = await requireRole("Administrador");
  if (!profile) return null;
  if (!profile.permisos.includes(permission) || (options?.global && profile.centroId !== null)
    || (options?.center && profile.centroId !== null && options.center !== profile.centroId)) notFound();
  return profile;
}
