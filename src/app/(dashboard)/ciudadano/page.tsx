import { PortalPage } from "@/components/ui/layout";
import { CitizenDashboard } from "@/features/citizen/screens";

export default function Page() {
  return <PortalPage><Content /></PortalPage>;
}

function Content() {
  return <CitizenDashboard />;
}

