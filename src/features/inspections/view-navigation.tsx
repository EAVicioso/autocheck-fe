import Link from "next/link";
import { cn } from "@/components/ui/classes";

type View = { href: string; label: string; current: boolean };

export function ViewNavigation({ label, items }: { label: string; items: readonly View[] }) {
  return <nav aria-label={label}>
    <ul className="flex flex-wrap gap-4">{items.map((item) => <li key={item.href}>
      <Link href={item.href} aria-current={item.current ? "page" : undefined} className={cn(
        "flex min-h-11 items-center rounded-control border border-subtle px-4 hover:bg-surface",
        item.current && "border-brand-primary bg-surface font-semibold text-brand-primary",
      )}>{item.label}</Link>
    </li>)}</ul>
  </nav>;
}
