"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ChatbotWidget } from "@/components/ui/chatbot-widget";
import { Button } from "@/components/ui/controls";
import { Drawer } from "@/components/ui/dialog";
import { useSession } from "@/features/identity/session-context";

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
    if (signal.aborted) return "unavailable" as const;
    const profile = await session.revalidate();
    if (signal.aborted || (profile && profile.id !== session.profile?.id)) return "invalid" as const;
    return profile ? "renewed" as const : "unavailable" as const;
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
