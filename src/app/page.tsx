import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays, CarFront, ClipboardCheck, FileCheck2, MapPin, ShieldCheck } from "lucide-react";
import { ActionLink } from "@/components/ui/controls";
import { AcademicDisclaimerBanner, Card, SkipToContent } from "@/components/ui/layout";

const steps = [
  { label: "Crea tu cuenta", detail: "Registra tus datos de acceso y agrega tu vehículo.", icon: CarFront },
  { label: "Agenda tu cita", detail: "Elige un centro, una fecha y un horario disponible.", icon: CalendarDays },
  { label: "Realiza la inspección", detail: "Presenta el vehículo en el centro y consulta el resultado.", icon: ClipboardCheck },
  { label: "Obtén el certificado", detail: "Si apruebas, descarga el PDF y comparte su enlace de verificación.", icon: FileCheck2 },
];

export default function Home() {
  return (
    <>
      <SkipToContent />
      <header className="border-b border-brand-tint">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 text-primary">
            <span className="grid size-11 place-items-center rounded-control bg-brand-primary text-on-brand"><ShieldCheck aria-hidden /></span>
            <span className="grid"><strong className="text-xl tracking-tight">AutoCheck</strong><span className="text-xs font-semibold text-muted">ITV Dominicana</span></span>
          </Link>
          <nav aria-label="Acceso público" className="flex flex-wrap items-center gap-3 text-sm">
            <Link href="#centros" className="px-2 py-3">Centros</Link>
            <Link href="#preguntas" className="px-2 py-3">Preguntas frecuentes</Link>
            <Link href="/login" className="px-2 py-3 font-semibold">Iniciar sesión</Link>
            <ActionLink href="/registro">Registrarme</ActionLink>
          </nav>
        </div>
      </header>
      <main id="contenido" tabIndex={-1}>
        <section className="bg-brand-tint/35">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 md:py-20">
            <div className="space-y-5">
              <p className="text-sm font-bold tracking-wide text-brand-primary uppercase">Inspección técnica vehicular</p>
              <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl"><span className="sr-only">AutoCheck · </span>Gestiona tu inspección vehicular</h1>
              <p className="max-w-lg text-lg text-muted">Agenda una cita, consulta el resultado de tu inspección y descarga tu certificado digital desde un solo lugar.</p>
              <div className="flex flex-wrap gap-3">
                <ActionLink href="/login">Agendar inspección <ArrowRight className="size-4" aria-hidden /></ActionLink>
                <ActionLink secondary href="/verificar">Verificar certificado</ActionLink>
              </div>
            </div>
            <Image src="/inspection-center.jpg" width={512} height={279} alt="Vehículo sobre la rampa de un centro moderno de inspección" preload
              sizes="(max-width: 767px) 100vw, 50vw" className="h-auto w-full rounded-panel shadow-panel" />
          </div>
        </section>
        <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
          <AcademicDisclaimerBanner />
          <section aria-labelledby="proceso" className="space-y-4">
            <h2 id="proceso" className="text-2xl font-bold">Cómo funciona</h2>
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(({ label, detail, icon: Icon }) => <li key={label}><Card className="h-full space-y-3 border-brand-tint">
                <span className="grid size-11 place-items-center rounded-control bg-brand-tint text-brand-primary"><Icon aria-hidden /></span>
                <h3 className="font-semibold">{label}</h3><p className="text-sm text-muted">{detail}</p>
              </Card></li>)}
            </ol>
          </section>
          <div className="grid items-start gap-4 md:grid-cols-2">
            <Card id="centros" className="space-y-4 border-brand-tint">
              <MapPin aria-hidden className="text-brand-primary" /><h2 className="text-xl font-bold">Encuentra un centro</h2>
              <p className="text-muted">Inicia sesión para consultar los centros activos y sus horarios disponibles.</p>
              <ActionLink secondary href="/login">Consultar centros</ActionLink>
            </Card>
            <Card id="preguntas" className="space-y-4 border-brand-tint">
              <h2 className="text-xl font-bold">Preguntas frecuentes</h2>
              <details><summary className="cursor-pointer font-semibold">¿Qué necesito para agendar?</summary><p className="mt-2 text-muted">Una cuenta y un vehículo registrado en tu perfil.</p></details>
              <details><summary className="cursor-pointer font-semibold">¿Cómo verifico un certificado?</summary><p className="mt-2 text-muted">Escanea el QR del PDF o pega el enlace en la página de verificación.</p></details>
            </Card>
          </div>
        </div>
      </main>
      <footer className="bg-primary px-6 py-7 text-on-brand"><div className="mx-auto flex max-w-7xl justify-between gap-4"><strong>AutoCheck</strong><span>ITV Dominicana · Proyecto académico</span></div></footer>
    </>
  );
}
