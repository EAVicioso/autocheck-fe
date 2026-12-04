---
id: owner-b-inspector-cert
owner: B
write_scope: ["src/features/{inspections,certificates,history}/**", "src/app/(dashboard)/inspector/**", "src/app/(dashboard)/ciudadano/{inspecciones,historial,certificados}/**", "src/app/{verificar,api/certificados}/**", "e2e/inspection-certificate.spec.ts"]
forbidden_scope: ["src/core/**", "src/components/ui/**", "src/features/{appointments,payments,identity,admin,dashboards,audit,chatbot,assistance}/**"]
context_reads: [".agents/API_CONTRACT.md", ".agents/DESIGN.md", ".agents/memories/domain-invariants-srs-backend.md", ".agents/memories/traceability-matrix.md", ".agents/tasks/02-owner-b-inspector-cert-qr.md"]
cu_rf_pa: ["CU-05–07", "CU-10", "RF-INS-01", "RF-CER-01/02", "NT-002-2019", "PA-05–07", "PA-10"]
---

## Scope & Deliverables

Implementar el [backlog B](../tasks/02-owner-b-inspector-cert-qr.md) sobre los flujos de inspección, historial, reinspección, emisión y verificación existentes.

## Invariants & Guardrails

Aplicar la [memoria de dominio](../memories/domain-invariants-srs-backend.md). Coordinar asignación y M con C, y entrada para reservar reinspección con A.

## Verification

Verificar resultados, concurrencia por versión, permisos, PDF/QR e interacción táctil con la [matriz QA](../tasks/99-qa-pa-e2e-matrix.md).
