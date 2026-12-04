"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "@/shared/notifications/context";
import { Button } from "@/components/ui/controls";
import type { SessionProfile } from "./profile";
import { useSession } from "./session-context";

export function SessionControls({ profile }: { profile: SessionProfile }) {
  const session = useSession();
  const { initialize } = session;
  const role = profile.rol;
  const router = useRouter();
  const { notify } = useNotifications();
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    initialize(profile);
  }, [initialize, profile]);

  useEffect(() => {
    if (closing) return;
    if (session.status === "expired") router.replace("/sesion-expirada");
    if (session.status === "anonymous") router.replace("/login");
    if (session.status === "active" && session.profile.rol !== role) router.refresh();
  }, [closing, role, router, session.status, session.profile]);

  async function logout() {
    setClosing(true);
    try {
      await session.logout();
    } catch {
      notify({ kind: "error", message: "No se pudo confirmar el cierre de sesión con AutoCheck." });
    } finally {
      window.location.replace("/login");
    }
  }

  return <Button size={role === "Inspector" ? "touch" : "default"} variant="secondary" disabled={closing} onClick={() => void logout()}>Cerrar sesión</Button>;
}
