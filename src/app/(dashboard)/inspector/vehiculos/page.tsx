import { PortalPage } from "@/components/ui/layout";
import { VehicleLookup } from "@/features/admin/workspace";

export default function Page(props: PageProps<"/inspector/vehiculos">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/inspector/vehiculos">) { return <VehicleLookup search={await searchParams} role="Inspector" />; }
