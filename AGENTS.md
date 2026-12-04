<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AutoCheck frontend

## Arquitectura y reglas de trabajo

- Next.js App Router, React, TypeScript estricto, Tailwind CSS, React Hook Form + Zod, React Context y Supabase Auth/Realtime.
- Frontend modular por feature. Vertical Slice Architecture pertenece a .NET. Sigue la [guía de estructura](.agents/skills/feature-slices-architecture.md).
- Usa el [contrato HTTP](.agents/API_CONTRACT.md), el [handoff](.agents/BACKEND_CONTEXT_TRANSFER.md) y la [guía RBAC](.agents/skills/rbac-security-timezone.md). Ante divergencias de contrato, consulta antes de cambiar el wire.
- Para pantallas, aplica el [sistema de diseño](.agents/DESIGN.md) y registra evidencia según el [flujo Stitch](.agents/skills/stitch-mcp-workflow.md).
- Para features y fixes, aplica las [puertas de pruebas y CI](.agents/skills/testing-e2e-ci.md) y la [matriz PA](.agents/tasks/99-qa-pa-e2e-matrix.md).
- Para ramas, aprobación y ciclo A → B → C → A, aplica la [guía Git y PR](.agents/skills/git-pr-workflow.md). Formato de entrega en la [plantilla](.github/PULL_REQUEST_TEMPLATE.md).

## Ownership & Division of Responsibilities

| Owner | Slices y rutas | CU / RF / PA | Familias HTTP (`/api`) | Entregables Stitch y funcionales |
| --- | --- | --- | --- | --- |
| A · Sebastián Tavares | `src/features/{citizen,vehicles,appointments,payments}/`. Onboarding en `(auth)` y UI de `identity`; Realtime en `availability`; `/ciudadano/{perfil,vehiculos,citas,pagos}`. | CU-01–04 · RF-CIT-01–03 · IS-03 · IC-03 · RS-09–11 · PA-01–04 | `auth`, `usuarios/me`, `vehiculos`, `catalogos`, `centros/{id}/disponibilidad`, `citas`, `pagos/intentos` | Registro y login, perfil y vehículos, pasos de reserva, retención, Realtime y checkout sandbox. [Backlog A](.agents/tasks/01-owner-a-auth-citizen-booking.md) |
| B · Manuel Polo | `src/features/{inspections,certificates,history}/`, `src/app/verificar/`. `/inspector`, `/ciudadano/{historial,inspecciones,certificados}`. | CU-05–07/10 · RF-INS-01 · RF-CER-01/02 · NT-002-2019 · PA-05–07/10 | `citas`, `catalogos`, `inspecciones`, `vehiculos/{id}/historial`, `certificados` | Inspección táctil, matriz de defectos y cierre, historial/reinspección, PDF firmado y QR público. [Backlog B](.agents/tasks/02-owner-b-inspector-cert-qr.md) |
| C · Engels Vicioso | `src/components/ui/`, `src/core/`, `src/features/{admin,dashboards,audit,chatbot}/`. Conserva `src/features/assistance/`. Shell, Auth/RBAC transversal, `/admin`, `/ciudadano/soporte`. | CU-08/09/11–13 · RF-DAS-01–03 · RF-CHAT-01/02 · RAE-01/02 · RS-03 · IS-05 · PA-08/09/11–13 | `usuarios`, `roles`, `permisos`, `centros`, `citas/{id}/inspector`, `configuracion/reglas-inspeccion`, `reportes`, `auditorias`, `asistencia` | Centrado, sidebar y proporciones, acceso, centros/rampas/M, métricas, alertas, auditoría y drawer de asistencia. [Backlog C](.agents/tasks/03-owner-c-admin-analytics-chatbot.md) |

A coordina con C para cambios de sesión, guards o primitivos. B coordina con C para asignación de inspector y vigencia de M, y con A para enlazar historial/reinspección desde el portal ciudadano.

## Índice de .agents/

- [Desarrollo y CI](README.md)
- [Contrato HTTP](.agents/API_CONTRACT.md)
- [Invariantes y handoff del backend](.agents/BACKEND_CONTEXT_TRANSFER.md)
- [Sistema de diseño](.agents/DESIGN.md)
- Perfiles en [agents/](.agents/agents/) · [A](.agents/agents/owner-a-citizen-booking.md) · [B](.agents/agents/owner-b-inspector-cert.md) · [C](.agents/agents/owner-c-admin-core-ui.md) · [Auditor Stitch](.agents/agents/ui-stitch-auditor.md)
- Memorias en [memories/](.agents/memories/) · [Dominio](.agents/memories/domain-invariants-srs-backend.md) · [Trazabilidad CU/RF/PA](.agents/memories/traceability-matrix.md) · [Auditoría Stitch](.agents/memories/ui-stitch-drift-audit.md)
- Tareas en [tasks/](.agents/tasks/) · [Shell y primitivos](.agents/tasks/00-shell-sidebar-ui-proportions.md) · [QA](.agents/tasks/99-qa-pa-e2e-matrix.md)
- [Proyecto Stitch 11913831292782401288](https://stitch.google.com/projects/11913831292782401288?pli=1)

### [Skills](.agents/skills/)

1. [UI y Design System](.agents/skills/ui-design-system.md)
2. [Flujo Stitch MCP](.agents/skills/stitch-mcp-workflow.md)
3. [Arquitectura modular por feature](.agents/skills/feature-slices-architecture.md)
4. [API y contratos Zod](.agents/skills/api-zod-contracts.md)
5. [RBAC, seguridad y zona horaria](.agents/skills/rbac-security-timezone.md)
6. [Pruebas y CI](.agents/skills/testing-e2e-ci.md)
7. [Git y PR](.agents/skills/git-pr-workflow.md)
