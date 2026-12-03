import { PortalPage } from "@/components/ui/layout";
import { VehicleList } from "@/features/citizen/screens";

export default function Page(props: PageProps<"/ciudadano/vehiculos">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/ciudadano/vehiculos">) { return <VehicleList search={await searchParams} />; }
