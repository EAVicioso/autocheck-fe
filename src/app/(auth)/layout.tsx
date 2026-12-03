import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AppShell, Card } from "@/components/ui/layout";
import type { ReactNode } from "react";

export default function IdentityLayout({ children }: { children: ReactNode }) {
  return <AppShell>
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-panel border border-brand-tint shadow-panel md:grid-cols-5">
      <section className="space-y-5 bg-primary p-6 text-on-brand md:col-span-2 md:p-10">
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-bold text-on-brand"><ShieldCheck aria-hidden /> AutoCheck</Link>
        <p className="text-2xl font-bold">ITV Dominicana</p>
        <p>Portal de inspección técnica vehicular.</p>
      </section>
      <Card className="space-y-5 rounded-none border-0 shadow-none md:col-span-3 md:p-10">{children}</Card>
    </div>
  </AppShell>;
}
