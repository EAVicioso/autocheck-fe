import { PortalPage } from "@/components/ui/layout";
import { VehicleEditor } from "@/features/vehicles/pages";

export default function Page(props: PageProps<"/ciudadano/vehiculos/[id]/editar">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ params }: PageProps<"/ciudadano/vehiculos/[id]/editar">) { return <VehicleEditor id={(await params).id} />; }
