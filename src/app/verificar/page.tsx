import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Button, Input } from "@/components/ui/controls";
import { AlertBanner } from "@/components/ui/feedback";
import { AppShell, Card, PageHeader } from "@/components/ui/layout";
import { certificateLink } from "@/features/certificates/public-verification-input";

async function Lookup({ searchParams }: PageProps<"/verificar">) {
  const { enlace } = await searchParams;
  if (typeof enlace !== "string") return null;
  const url = certificateLink(enlace);
  if (url) redirect(url);
  return <AlertBanner variant="error">El enlace no contiene un certificado y un hash válidos.</AlertBanner>;
}

export default function Page(props: PageProps<"/verificar">) {
  return <AppShell>
    <PageHeader title="Verificar certificado" description="Escanea el QR del PDF o pega el enlace de verificación." />
    <Card className="max-w-2xl">
      <form action="/verificar" className="space-y-4">
        <label className="block space-y-1"><span>Enlace de verificación</span><Input name="enlace" maxLength={2048} required /></label>
        <Button type="submit">Verificar certificado</Button>
      </form>
    </Card>
    <Suspense><Lookup {...props} /></Suspense>
  </AppShell>;
}
