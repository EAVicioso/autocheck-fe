import { PortalPage } from "@/components/ui/layout";
import { AppointmentDetail } from "@/features/appointments/screens";

export default function Page(props: PageProps<"/ciudadano/citas/[id]">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ params, searchParams }: PageProps<"/ciudadano/citas/[id]">) { const [route, search] = await Promise.all([params, searchParams]); return <AppointmentDetail id={route.id} cancelled={search.cancelada === "1"} />; }
