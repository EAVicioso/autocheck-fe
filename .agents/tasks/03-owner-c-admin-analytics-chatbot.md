---
id: 03-owner-c-admin-analytics-chatbot
owner: C
status: proposed
---

# Administración, analítica y chatbot

Aplicar [RBAC](../skills/rbac-security-timezone.md), [dominio](../memories/domain-invariants-srs-backend.md) y [auditoría Stitch](../memories/ui-stitch-drift-audit.md).

| ID | Owner | Priority | DependsOn | StitchRef | TargetPaths | CU/RF/PA | DoneCriteria |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | C | P0 | SHELL-02 | `a05fcb04e79f4aa689e646997c4983fc`, `1f01aedae23b49c7833065031ce720da`, `51034cd73cc0419a8244870dbda4fa74` | `src/features/admin/{centers,forms,rules,users,oversight}.tsx`, `src/features/admin/actions.ts`, `src/app/(dashboard)/admin/{centros,reglas,usuarios,citas}/` | CU-11/12 y dependencia CU-05, RAE-01/02, RS-03, PA-05b/11/12 | Flujo de centro/rampa/horario y asignación de inspector por alcance. Editar M versionado solo con permiso global. Estados de contención para citas/retenciones activas. Acceso versionado y verificado tras mutación. |
| C-02 | C | P1 | SHELL-02 | `dd1dba05e503435da645d879513badd2`, `452cdaa8bf5c44028afc1ac45d682c1c` | `src/features/dashboards/{dashboard.tsx,report-filters.ts,report-view-model.ts}`, `src/app/(dashboard)/admin/reportes/page.tsx` | CU-08, RF-DAS-01–03, PA-08 | Filtros coherentes, rejilla responsive de métricas, carga/vacío/error y checkpoint local. Alerta expresa numerador/21, periodo y carácter preventivo. |
| C-03 | C | P1 | SHELL-02 | `a05fcb04e79f4aa689e646997c4983fc` (composición de tabla) | `src/features/audit/audit-log.tsx`, `src/app/(dashboard)/admin/auditoria/page.tsx`, `src/core/access.ts` | CU-13, RS-03, PA-13 | Listado inmutable con cursor, filtros y detalle sanitizado. Admin local y visitante sin permiso rechazados tanto por ruta como por HTTP. |
| C-04 | C | P1 | SHELL-02 | `f91a33dcfd944be0b48765a73ce630c6` | `src/features/assistance/widget-slot.tsx`, `src/components/ui/{chatbot-widget,dialog}.tsx`, `src/features/chatbot/route-handler.ts`, `src/app/(dashboard)/ciudadano/soporte/page.tsx` | CU-09, RF-CHAT-01/02, IS-05, PA-09 | Drawer autenticado, compositor accesible, cierre Escape y retorno de foco. Contrato y 503 exactos, aborto a 3 s y reintento explícito, sin historial persistente ni mutaciones de negocio. |
