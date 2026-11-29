import { PortalPage } from "@/components/ui/layout";
import { Audit } from "@/features/admin/oversight";

export default function Page(props: PageProps<"/admin/auditoria">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/auditoria">) { return <Audit search={await searchParams} />; }
