import { PortalPage } from "@/components/ui/layout";
import { Reports } from "@/features/admin/oversight";

export default function Page(props: PageProps<"/admin/reportes">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/reportes">) { return <Reports search={await searchParams} />; }
