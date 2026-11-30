import type { ReactNode } from "react";
import Link from "next/link";
import { ProtectedLayout } from "@/features/identity/guards";

export default function Layout({ children }: { children: ReactNode }) {
  return <ProtectedLayout role="Ciudadano">
    <nav aria-label="Servicios del ciudadano" className="flex">
      <Link className="inline-flex min-h-11 items-center underline" href="/ciudadano/historial">Historial vehicular</Link>
    </nav>
    {children}
  </ProtectedLayout>;
}
