import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "./feedback";
import { Card } from "./layout";

export function RecordTable({ title, columns, rows, empty = "No hay resultados." }: {
  title: string; columns: readonly string[]; rows: readonly { id: string; cells: ReactNode[] }[]; empty?: string;
}) {
  return <Card className="space-y-3">
    <h2 className="text-lg font-semibold">{title}</h2>
    {rows.length ? <div tabIndex={0} role="region" aria-label={title} className="overflow-auto">
      <table className="w-full text-left text-sm" aria-label={title}>
        <thead className="bg-brand-tint/50 text-primary"><tr>{columns.map(column =>
          <th key={column} scope="col" className="p-3">{column}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id} className="border-t border-brand-tint">
          {row.cells.map((cell, index) => <td key={index} className="p-3 align-top">{cell}</td>)}
        </tr>)}</tbody>
      </table>
    </div> : <EmptyState message={empty} />}
  </Card>;
}

export function Pager({ path, page, more, filters, cursor }: {
  path: string; page: number; more?: boolean; cursor?: string | null;
  filters?: Record<string, string | undefined>;
}) {
  const url = (values: Record<string, string | undefined>) => ({
    pathname: path, query: { ...filters, ...values },
  });
  return <nav aria-label="Paginación" className="flex flex-wrap items-center gap-4 text-sm">
    {page > 1 && <Link href={url({ pagina: String(page - 1), cursor: undefined })}>Anterior</Link>}
    <span>Página {page}</span>
    {page < 500000 && (cursor || more) && <Link href={url({ pagina: String(page + 1), cursor: cursor || undefined })}>Siguiente</Link>}
  </nav>;
}
