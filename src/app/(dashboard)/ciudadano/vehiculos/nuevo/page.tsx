import { PortalPage } from "@/components/ui/layout";
import { VehicleScreen } from "@/features/citizen/screens";

export default function Page() {
  return <PortalPage><Content /></PortalPage>;
}

function Content() { return <VehicleScreen />; }
