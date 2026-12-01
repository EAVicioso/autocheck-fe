"use client";

import { Button, LabeledControl, Select } from "@/components/ui/controls";
import { AlertBanner, LoadingSkeleton } from "@/components/ui/feedback";
import { newDraft } from "@/features/payments/draft";
import { paymentScenario, type StartCommand } from "@/features/payments/contract";
import { usePaymentDraft } from "@/features/payments/use-payment-draft";

export function PaymentConfirmation({ actor, selection }: {
  actor: string;
  selection: Omit<StartCommand["body"], "escenario">;
}) {
  const { draft, ready, submitting, message, send } = usePaymentDraft(actor);
  if (!ready) return <LoadingSkeleton label="Consultando el intento de pago." />;
  return <div className="space-y-3">
    {message && <AlertBanner variant="error">{message}</AlertBanner>}
    {draft ? <>
      <p>Tienes un intento de pago por consultar. Se conservarán los datos del envío original.</p>
      <Button size="touch" disabled={submitting} onClick={() => void send(draft)}>
        {draft.intentoId ? "Consultar pago" : "Reintentar el mismo envío"}
      </Button>
    </> : <form method="post" className="space-y-3" onSubmit={event => {
      event.preventDefault();
      const scenario = paymentScenario.safeParse(new FormData(event.currentTarget).get("escenario"));
      if (scenario.success) void send(newDraft({ ...selection, escenario: scenario.data }));
    }}>
      <fieldset disabled={submitting} className="space-y-3">
        <LabeledControl label="Escenario de prueba">
          <Select name="escenario" defaultValue="APROBADO">
            <option value="APROBADO">Aprobar pago</option>
            <option value="RECHAZADO">Rechazar pago</option>
            <option value="ERROR">Simular error</option>
          </Select>
        </LabeledControl>
        <Button size="touch" type="submit">Simular pago</Button>
      </fieldset>
    </form>}
  </div>;
}
