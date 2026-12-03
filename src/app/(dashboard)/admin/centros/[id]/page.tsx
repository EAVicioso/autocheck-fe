import { PortalPage } from "@/components/ui/layout";
import { CenterDetails } from "@/features/admin/centers";

export default function Page(props: PageProps<"/admin/centros/[id]">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ params, searchParams }: PageProps<"/admin/centros/[id]">) { const [route, search] = await Promise.all([params, searchParams]); return <CenterDetails id={route.id} saved={search.guardado === "1"} />; }
