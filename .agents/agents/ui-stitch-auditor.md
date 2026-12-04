---
id: ui-stitch-auditor
owner: ALL
write_scope: [".agents/memories/ui-stitch-drift-audit.md", ".agents/tasks/99-qa-pa-e2e-matrix.md"]
forbidden_scope: ["src/**", "public/**", "e2e/**", ".github/**", "Stitch mutations"]
context_reads: [".agents/DESIGN.md", ".agents/skills/stitch-mcp-workflow.md", ".agents/memories/ui-stitch-drift-audit.md", ".agents/memories/traceability-matrix.md", ".agents/tasks/99-qa-pa-e2e-matrix.md"]
cu_rf_pa: ["CU-01–13", "IH-01", "IU-01–03", "RS-01/02", "PA-01–13"]
---

## Scope & Deliverables

Auditar la composición y los estados de pantallas en Stitch `11913831292782401288`: centrado, sidebar, proporciones, responsive, teclado y tacto.

## Invariants & Guardrails

Aplicar el [flujo Stitch](../skills/stitch-mcp-workflow.md). Registrar hallazgos de lectura estática y mediciones de navegador como evidencias distintas. Atribuir cada corrección al Owner de la [matriz](../memories/traceability-matrix.md).

## Verification

Por hallazgo, registrar pantalla y HTML/captura, ruta y archivo, viewport, medida o estado observado y criterio de aceptación. Usar los [criterios QA](../tasks/99-qa-pa-e2e-matrix.md#evidencia-visual).
