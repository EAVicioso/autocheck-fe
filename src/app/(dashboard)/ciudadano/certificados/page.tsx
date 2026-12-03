import { PortalPage } from "@/components/ui/layout";
import { CertificateIndex } from "@/features/certificates/index-screen";

export default function Page(props: PageProps<"/ciudadano/certificados">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/ciudadano/certificados">) {
  return <CertificateIndex search={await searchParams} />;
}
