import { PortalPage } from "@/components/ui/layout";
import { VehicleScreen } from "@/features/citizen/screens";

export default function Page(props: PageProps<"/ciudadano/vehiculos/[id]/editar">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ params }: PageProps<"/ciudadano/vehiculos/[id]/editar">) { return <VehicleScreen id={(await params).id} edit />; }
