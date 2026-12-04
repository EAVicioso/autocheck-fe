"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ChatbotWidget } from "@/components/ui/chatbot-widget";
import { Button } from "@/components/ui/controls";
import { Drawer } from "@/components/ui/dialog";
import { useSession } from "@/features/identity/session-context";
import { sessionAction, SessionActionError } from "@/features/identity/bff-client";

export function AssistanceSlot() {
  const path = usePathname();
  return path === "/ciudadano/soporte" ? null : <AssistanceLauncher floating />;
}

export function AssistanceLauncher({ floating = false }: { floating?: boolean }) {
  const session = useSession();
  return session.status === "active" ? <ActiveAssistance key={session.profile.id} floating={floating} /> : null;
}

function ActiveAssistance({ floating }: { floating: boolean }) {
  const session = useSession();
  const [open, setOpen] = useState(false);
  async function recoverSession(signal: AbortSignal) {
    // The assistance DTO intentionally collapses both upstream 401 variants.
    // The profile endpoint classifies the rejection and commits cookie changes.
    try {
      const profile = await sessionAction("perfil", undefined, signal);
      if (signal.aborted) return "unavailable" as const;
      if (profile.id !== session.profile?.id) {
        session.clear();
        return "invalid" as const;
      }
      return "renewed" as const;
    } catch (error) {
      if (!signal.aborted && error instanceof SessionActionError && [401, 403, 404].includes(error.status)) {
        session.clear(error.problem?.codigo === "SESION_EXPIRADA");
        return "invalid" as const;
      }
      return "unavailable" as const;
    }
  }
  return <div className={floating ? "h-20" : undefined}>
    <Button size="touch" aria-haspopup="dialog" onClick={() => setOpen(true)}
      className={floating ? "fixed right-4 bottom-4 z-20 gap-2 shadow-panel sm:right-6 sm:bottom-6" : "gap-2"}>
      <MessageCircle aria-hidden className="size-5" /> Abrir asistencia
    </Button>
    <Drawer open={open} title="Asistente de AutoCheck" onClose={() => setOpen(false)}>
      <p className="mb-4 text-sm text-muted">
        El asistente ofrece información. Realiza tus citas, pagos y solicitudes de certificados desde las secciones del portal.
      </p>
      {open && <ChatbotWidget onUnauthorized={recoverSession} />}
    </Drawer>
  </div>;
}
