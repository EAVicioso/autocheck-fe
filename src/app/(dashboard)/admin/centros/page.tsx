import { PortalPage } from "@/components/ui/layout";
import { Centers } from "@/features/admin/centers";

export default function Page(props: PageProps<"/admin/centros">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/centros">) { return <Centers search={await searchParams} />; }
