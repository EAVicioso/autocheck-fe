"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CitizenRequestError, citizenRequest } from "./client";
import { clearDraft, readDraft, storeDraft, type PaymentDraft } from "./draft";

export function usePaymentDraft(actor: string) {
  const router = useRouter();
  const [draft, setDraft] = useState<PaymentDraft>();
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const running = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => { setDraft(readDraft(actor)); setReady(true); }, 0);
    return () => clearTimeout(timer);
  }, [actor]);

  async function send(attempt: PaymentDraft) {
    if (running.current) return;
    running.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      if (attempt.intentoId) {
        await citizenRequest({ action: "payment", id: attempt.intentoId });
        router.push("/ciudadano/pagos/" + attempt.intentoId);
        return;
      }
      try {
        storeDraft(actor, attempt);
      } catch {
        setMessage("No se pudo guardar la reserva en esta pestaña. Habilita el almacenamiento para iniciar el pago.");
        return;
      }
      setDraft(attempt);
      const result = await citizenRequest(attempt.command);
      const next = { ...attempt, intentoId: result.intentoId };
      setDraft(next);
      // The original key remains recoverable if saving the returned ID fails.
      try { storeDraft(actor, next); } catch { /* Navigate to the known attempt anyway. */ }
      router.push("/ciudadano/pagos/" + result.intentoId);
    } catch (error) {
      if (error instanceof CitizenRequestError && error.status === 401) {
        router.replace("/login?renovar=1");
      } else if (error instanceof CitizenRequestError && [400, 403, 404, 409].includes(error.status)) {
        clearDraft(actor, { key: attempt.command.key });
        setDraft(undefined);
        setMessage(attempt.intentoId ? "El intento ya no está disponible. Selecciona un horario."
          : error.problem?.codigo === "BLOQUE_NO_DISPONIBLE" ? "Ese horario ya no está libre. Selecciona otro."
          : "No se pudo iniciar el pago. Revisa la selección.");
      } else {
        setMessage("No se pudo confirmar el inicio. Reintenta el mismo envío.");
      }
    } finally {
      running.current = false;
      setSubmitting(false);
    }
  }

  return { draft, ready, submitting, message, send };
}
