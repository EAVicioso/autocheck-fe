import { PortalPage } from "@/components/ui/layout";
import { AdminDashboard } from "@/features/admin/oversight";

export default function Page() {
  return <PortalPage><Content /></PortalPage>;
}

function Content() {
  return <AdminDashboard />;
}
