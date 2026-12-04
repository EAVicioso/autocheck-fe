"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useHydrated } from "@/core/use-hydrated";
import { askAssistance } from "@/features/assistance/client";
import { assistanceFallback, assistanceSchema } from "@/features/assistance/contract";
import { Button, Textarea } from "./controls";
import { ErrorState } from "./feedback";
import { FormField } from "./form-field";
import type { Asistencia } from "@/shared/api/contract.generated";

const categoryLabels = {
  USO_PLATAFORMA: "Uso de AutoCheck",
  ITV: "Inspección técnica vehicular",
  FUERA_DE_ALCANCE: "Fuera de alcance",
  NO_DETERMINADA: "Asistencia",
} satisfies Record<Asistencia["categoria"], string>;

type Feedback = { message: string; retry: boolean; error?: boolean; title?: string };

function replyTitle(reply: Asistencia) {
  if (reply.codigo === "INFORMACION_INSUFICIENTE") return "Información insuficiente";
  if (reply.codigo === "FUERA_DE_ALCANCE") return categoryLabels.FUERA_DE_ALCANCE;
  return categoryLabels[reply.categoria];
}

export function ChatbotWidget({ onUnauthorized, send = askAssistance }: {
  onUnauthorized(signal: AbortSignal): void | Promise<"renewed" | "invalid" | "unavailable">;
  send?: typeof askAssistance;
}) {
  const { control, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(assistanceSchema), defaultValues: { consulta: "" },
  });
  const activeRequest = useRef<AbortController | null>(null);
  const ready = useHydrated();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    return handleSubmit(async (input) => {
      if (activeRequest.current) return;
      const controller = new AbortController();
      activeRequest.current = controller;
      setFeedback(null);
      try {
        const result = await send(input, controller.signal);
        if (controller.signal.aborted) return;
        if (result.status === 401) {
          const session = await onUnauthorized(controller.signal);
          if (controller.signal.aborted || !session || session === "invalid") return;
          setFeedback({ retry: true, error: true, message: session === "renewed"
            ? "Sesión verificada. Puedes reintentar la consulta."
            : "No se pudo verificar la sesión. Intenta de nuevo." });
          return;
        }
        if (result.source !== "http" || result.status === 503) {
          setFeedback({ message: assistanceFallback.respuesta, error: true, retry: true });
        } else if (result.status === 200 && result.reply) {
          setFeedback({ message: result.reply.respuesta, title: replyTitle(result.reply), retry: false });
          reset();
        } else {
          setFeedback({ message: result.reply?.respuesta ?? "No se pudo procesar la solicitud.", error: true, retry: false });
        }
      } catch {
        if (!controller.signal.aborted) setFeedback({ message: assistanceFallback.respuesta, error: true, retry: true });
      } finally {
        activeRequest.current = null;
      }
    })(event);
  }

  return <form method="post" noValidate onSubmit={submit} className="space-y-3">
    <FormField control={control} name="consulta" label="Consulta">{(field) => <Textarea {...field} disabled={!ready} />}</FormField>
    <Button type="submit" size="touch" aria-disabled={formState.isSubmitting} disabled={!ready}
      onClick={(event) => { if (formState.isSubmitting) event.preventDefault(); }}>
      {formState.isSubmitting ? "Consultando…" : feedback?.retry ? "Reintentar consulta" : "Enviar consulta"}
    </Button>
    {feedback && (feedback.error ? <ErrorState message={feedback.message} /> : <div role="status" className="space-y-1 wrap-anywhere">
      <p className="font-semibold">{feedback.title}</p><p className="whitespace-pre-wrap">{feedback.message}</p>
    </div>)}
  </form>;
}
