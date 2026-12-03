import { PortalPage } from "@/components/ui/layout";
import { Users } from "@/features/admin/workspace";

export default function Page(props: PageProps<"/admin/usuarios">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/usuarios">) { return <Users search={await searchParams} />; }
