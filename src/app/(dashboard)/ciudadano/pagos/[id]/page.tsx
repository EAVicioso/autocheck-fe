import { PortalPage } from "@/components/ui/layout";
import { PaymentDetail } from "@/features/appointments/screens";

export default function Page(props: PageProps<"/ciudadano/pagos/[id]">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ params }: PageProps<"/ciudadano/pagos/[id]">) { return <PaymentDetail id={(await params).id} />; }
