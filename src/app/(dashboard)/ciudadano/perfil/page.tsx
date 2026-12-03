import { PortalPage } from "@/components/ui/layout";
import { ProfileScreen } from "@/features/citizen/screens";

export default function Page(props: PageProps<"/ciudadano/perfil">) {
  return <PortalPage><Content {...props} /></PortalPage>;
}

async function Content({ searchParams }: PageProps<"/ciudadano/perfil">) {
  return <ProfileScreen saved={(await searchParams).guardado === "1"} />;
}
