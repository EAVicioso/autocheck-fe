import { PortalPage } from "@/components/ui/layout";
import { NewCenter } from "@/features/admin/centers";

export default function Page() {
  return <PortalPage><Content /></PortalPage>;
}

function Content() { return <NewCenter />; }
