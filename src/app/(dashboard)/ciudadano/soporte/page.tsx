import { ActionLink } from "@/components/ui/controls";
import { Card, PageHeader } from "@/components/ui/layout";
export default function Page() { return <><PageHeader title="Centro de soporte" description="Consulta cómo usar AutoCheck o cómo funciona la inspección técnica." /><Card className="space-y-4"><h2 className="text-lg font-semibold">Asistente de AutoCheck</h2><p>Pregunta por los pasos de una cita, los resultados de inspección o cómo descargar un certificado.</p><ActionLink href="#asistencia">Abrir asistencia</ActionLink></Card></>; }
