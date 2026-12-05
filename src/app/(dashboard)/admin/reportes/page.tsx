import { PortalPage } from "@/components/ui/layout";
import { Dashboard } from "@/features/dashboards/dashboard";

export default function Page(props: PageProps<"/admin/reportes">) {
  return <PortalPage><Dashboard search={props.searchParams} /></PortalPage>;
}
