import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { AppShell, Breadcrumb, Card, PageHeader, Topbar } from "./layout";
import { RoleSidebar } from "./role-sidebar";
import { Stepper } from "./stepper";
import { StatCard } from "./statistics";
import { Tabs } from "./tabs";

it("identifica la navegación actual, el contenido principal y el aviso académico", () => {
  const items = [{ href: "/inspector", label: "Inspector", current: true }];
  render(<AppShell sidebar={<RoleSidebar label="Portal" items={items} />} topbar={<Topbar>AutoCheck</Topbar>}>
    <Breadcrumb items={items} />
    <Card><PageHeader title="Área de inspección" /></Card>
  </AppShell>);
  expect(screen.getByRole("link", { name: "Inspector" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("navigation", { name: "Ruta de navegación" })).toHaveTextContent("Inspector");
  const heading = screen.getByRole("heading", { name: "Área de inspección" });
  expect(screen.getByRole("main")).toContainElement(heading);
  expect(heading.closest(".rounded-panel")).toHaveClass("p-4", "sm:p-6");
  expect(screen.getByText(/sin validez legal ni oficial ante INTRANT/)).toBeVisible();
});

it("permite abrir el menú compacto con teclado y devuelve el foco al cerrar", async () => {
  const user = userEvent.setup();
  render(<RoleSidebar label="Portal" items={[{ label: "Reportes", href: "/admin/reportes", current: true }]} />);
  const toggle = screen.getByRole("button", { name: "Menú del portal" });
  const navigation = screen.getByRole("navigation", { name: "Portal" });
  expect(toggle).toHaveAttribute("aria-controls", navigation.id);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(navigation).toHaveClass("hidden");
  await user.tab();
  await user.keyboard("{Enter}");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  await user.tab();
  expect(screen.getByRole("link", { name: "Reportes" })).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

it("mantiene orden y estado accesible en un progreso de varios pasos", () => {
  render(<Stepper label="Reserva" steps={["Centro", "Horario", "Revisión", "Pago"]} current={1} />);
  expect(screen.getByRole("list", { name: "Reserva" })).toHaveClass("flex-col", "sm:flex-row");
  const steps = screen.getAllByRole("listitem");
  expect(steps[0]).toHaveTextContent("Centro (completado)");
  expect(steps[1]).toHaveAttribute("aria-current", "step");
  expect(steps[3]).not.toHaveAttribute("aria-current");
});

it("muestra una métrica sin duplicar un checkpoint compartido", () => {
  render(<StatCard title="Rechazadas" value={2} closed={10} />);
  expect(screen.getByRole("heading", { name: "Rechazadas" })).toBeVisible();
  expect(screen.getByText("2")).toBeVisible();
  expect(screen.queryByText(/Última actualización/)).toBeNull();
});

it("activa los tabs con teclas y mantiene sus enlaces ARIA", async () => {
  const user = userEvent.setup();
  render(<Tabs label="Detalle" tabs={[
    { id: "a", label: "Resumen", content: "Resumen de inspección" },
    { id: "b", label: "Historial", content: "Historial del vehículo" },
  ]} />);
  await user.tab();
  await user.keyboard("{ArrowRight}");
  const tab = screen.getByRole("tab", { name: "Historial" });
  expect(tab).toHaveFocus();
  expect(tab).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tabpanel", { name: "Historial" })).toHaveTextContent("Historial del vehículo");
});
