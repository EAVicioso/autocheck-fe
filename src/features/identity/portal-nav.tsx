"use client";

import { usePathname } from "next/navigation";
import { RoleSidebar } from "@/components/ui/role-sidebar";

export type PortalItem = { label: string; href: string };
export function PortalNav({ items }: { items: PortalItem[] }) {
  const path = usePathname();
  const active = items.toSorted((a, b) => b.href.length - a.href.length).find(item =>
    path === item.href || (item.href !== items[0].href && path.startsWith(item.href + "/")));
  return <RoleSidebar label="Portal" items={items.map(item => ({ ...item, current: item === active }))} />;
}
