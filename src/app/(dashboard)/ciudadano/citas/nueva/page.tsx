import { PortalPage } from "@/components/ui/layout";
import { BookingScreen } from "@/features/appointments/screens";

export default function Page(props: PageProps<"/ciudadano/citas/nueva">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/ciudadano/citas/nueva">) { return <BookingScreen search={await searchParams} />; }
