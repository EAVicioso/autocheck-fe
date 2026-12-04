---
id: owner-c-admin-core-ui
owner: C
write_scope: ["src/components/ui/**", "src/core/**", "src/features/{admin,dashboards,audit,chatbot,assistance}/**", "src/features/identity/{guards,portal-nav,session-*,rotation}.*", "src/app/{layout.tsx,globals.css}", "src/app/(auth)/layout.tsx", "src/app/(dashboard)/*/layout.tsx", "src/app/(dashboard)/admin/**", "src/app/(dashboard)/ciudadano/soporte/**", "src/app/api/{session,asistencia}/**", "e2e/{administration-portal,dashboard-audit-chatbot,portal-navigation,section-c}.spec.ts"]
forbidden_scope: ["src/features/{citizen,vehicles,appointments,payments,availability,inspections,certificates,history}/**", "src/app/verificar/**"]
context_reads: [".agents/API_CONTRACT.md", ".agents/BACKEND_CONTEXT_TRANSFER.md", ".agents/DESIGN.md", ".agents/memories/ui-stitch-drift-audit.md", ".agents/memories/traceability-matrix.md", ".agents/tasks/00-shell-sidebar-ui-proportions.md", ".agents/tasks/03-owner-c-admin-analytics-chatbot.md"]
cu_rf_pa: ["CU-08/09/11–13", "RF-DAS-01–03", "RF-CHAT-01/02", "RAE-01/02", "RS-03", "IS-05", "PA-08/09/11–13"]
---

## Scope & Deliverables

Mantener shell, primitivos, sesiones/RBAC y [backlog C](../tasks/03-owner-c-admin-analytics-chatbot.md). Coordinar cambios de adopción en features con su Owner.

## Invariants & Guardrails

Aplicar [RBAC](../skills/rbac-security-timezone.md) y los [tokens y geometría](../DESIGN.md). Coordinar cambios en componentes compartidos de Auth con A.

## Verification

Aplicar [QA funcional/visual](../tasks/99-qa-pa-e2e-matrix.md), incluido acceso directo, permisos y cobertura de primitivos.
