import { PortalPage } from "@/components/ui/layout";
import { VehicleScreen } from "@/features/citizen/screens";

export default function Page(props: PageProps<"/ciudadano/vehiculos/[id]">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ params, searchParams }: PageProps<"/ciudadano/vehiculos/[id]">) { const [route, search] = await Promise.all([params, searchParams]); return <VehicleScreen id={route.id} saved={search.guardado === "1"} />; }
