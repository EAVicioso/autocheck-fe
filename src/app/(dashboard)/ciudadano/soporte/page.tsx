import { Card, PageHeader } from "@/components/ui/layout";
import { AssistanceLauncher } from "@/features/assistance/widget-slot";

export default function Page() {
  return <>
    <PageHeader title="Centro de soporte" description="Consulta cómo usar AutoCheck o cómo funciona la inspección técnica." />
    <Card className="max-w-3xl space-y-4">
      <h2 className="text-lg font-semibold">Asistente de AutoCheck</h2>
      <p>Pregunta por los pasos de una cita, los resultados de inspección o cómo descargar un certificado.</p>
      <AssistanceLauncher />
    </Card>
  </>;
}
