import { PortalPage } from "@/components/ui/layout";
import { Assignments } from "@/features/admin/workspace";

export default function Page(props: PageProps<"/admin/citas">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/citas">) { return <Assignments search={await searchParams} />; }
