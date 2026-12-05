import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { DataTable } from "./data-table";
import { RecordTable } from "./records";

it("conserva el filtro al navegar páginas servidas por el servidor", () => {
  render(<DataTable caption="Usuarios" columns={[{ id: "name", heading: "Nombre", render: (row) => row }]}
    rowKey={(row) => row} state={{ status: "ready", rows: ["Ana"], hasNext: true }} page={1}
    pageHref={(page) => "/admin/usuarios?nombre=Ana&pagina=" + page} />);
  expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
  expect(screen.getByRole("link", { name: "Siguiente" })).toHaveAttribute("href", "/admin/usuarios?nombre=Ana&pagina=2");
});

it("expone el scroll de las tablas al teclado y usa el cursor opaco del servidor", () => {
  render(<>
    <DataTable caption="Eventos" columns={[{ id: "name", heading: "Operación", render: (row) => row }]}
      rowKey={(row) => row} state={{ status: "ready", rows: ["Cambio"], hasNext: true }}
      cursors={{ next: "/admin/auditoria?cursor=a%2Fb" }} />
    <RecordTable title="Centros" columns={["Nombre"]} rows={[{ id: "1", cells: ["Centro"] }]} />
  </>);
  expect(screen.getByRole("region", { name: "Tabla desplazable · Eventos" })).toHaveAttribute("tabindex", "0");
  expect(screen.getByRole("region", { name: "Centros" })).toHaveAttribute("tabindex", "0");
  expect(screen.getByRole("columnheader", { name: "Nombre" })).toHaveClass("p-3");
  expect(screen.getByRole("link", { name: "Siguiente" })).toHaveAttribute("href", "/admin/auditoria?cursor=a%2Fb");
});
