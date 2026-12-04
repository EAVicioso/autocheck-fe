import "server-only";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/identity/guards";
import { hasAdminAccess } from "@/core/access";
import type { Permiso } from "@/shared/api/contract.generated";

export async function adminAccess(permission: Permiso, options?: { global?: boolean; center?: string }) {
  const profile = await requireRole("Administrador");
  if (!profile) return null;
  if (!hasAdminAccess(profile, { permission, global: options?.global }, options?.center)) notFound();
  return profile;
}
