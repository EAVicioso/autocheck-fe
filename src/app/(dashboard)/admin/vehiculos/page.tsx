import { PortalPage } from "@/components/ui/layout";
import { VehicleLookup } from "@/features/admin/workspace";

export default function Page(props: PageProps<"/admin/vehiculos">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/admin/vehiculos">) { return <VehicleLookup search={await searchParams} role="Administrador" />; }
