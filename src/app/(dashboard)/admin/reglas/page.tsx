import { PortalPage } from "@/components/ui/layout";
import { InspectionRules } from "@/features/admin/workspace";

export default function Page(props: PageProps<"/admin/reglas">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/reglas">) { return <InspectionRules search={await searchParams} />; }
