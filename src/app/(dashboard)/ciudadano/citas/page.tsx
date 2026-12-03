import { PortalPage } from "@/components/ui/layout";
import { AppointmentList } from "@/features/appointments/screens";

export default function Page(props: PageProps<"/ciudadano/citas">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/ciudadano/citas">) { return <AppointmentList search={await searchParams} />; }
