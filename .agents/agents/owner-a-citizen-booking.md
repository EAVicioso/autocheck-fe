---
id: owner-a-citizen-booking
owner: A
write_scope: ["src/features/{citizen,vehicles,appointments,payments,availability}/**", "src/features/identity/identity-form*", "src/features/identity/schemas*", "src/app/(auth)/*/page.tsx", "src/app/(dashboard)/ciudadano/{perfil,vehiculos,citas,pagos}/**", "src/app/api/{availability,ciudadano}/**", "e2e/{auth-rbac,citizen,appointments-payment}.spec.ts"]
forbidden_scope: ["src/core/**", "src/components/ui/**", "src/app/(auth)/layout.tsx", "src/features/{inspections,certificates,history,admin,dashboards,audit,chatbot,assistance}/**", "src/features/identity/{guards,session-*,rotation}.*"]
context_reads: [".agents/API_CONTRACT.md", ".agents/memories/domain-invariants-srs-backend.md", ".agents/memories/traceability-matrix.md", ".agents/tasks/01-owner-a-auth-citizen-booking.md"]
cu_rf_pa: ["CU-01–04", "RF-CIT-01–03", "IC-03", "IS-03", "RS-09–11", "PA-01–04"]
---

## Scope & Deliverables

Completar los pasos de onboarding, perfil, vehículos, reserva, disponibilidad y pago del [backlog A](../tasks/01-owner-a-auth-citizen-booking.md).

## Invariants & Guardrails

Aplicar la [memoria de dominio](../memories/domain-invariants-srs-backend.md). Coordinar sesión/guards con C e historial/reinspección con B. Los globs delimitan futuros trabajos autorizados.

## Verification

Entregar trazabilidad PA-01–04, evidencia IC-03 y comparación de las pantallas indicadas en el backlog. Aplicar [QA](../tasks/99-qa-pa-e2e-matrix.md).
