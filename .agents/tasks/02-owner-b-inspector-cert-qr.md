---
id: 02-owner-b-inspector-cert-qr
owner: B
status: proposed
---

# Inspección, certificado, QR e historial

Aplicar la [memoria de dominio](../memories/domain-invariants-srs-backend.md) y los [criterios táctiles](../DESIGN.md#shell-y-proporciones-objetivo--ih-01--rs-01--rs-02).

| ID | Owner | Priority | DependsOn | StitchRef | TargetPaths | CU/RF/PA | DoneCriteria |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B-01 | B | P0 | SHELL-02, C-01 | `6bc976ded81948d4b9e6180e2ea785ff`, `93d0019fe55045eaa9d20eaa729e9e95` | `src/features/inspections/{workspace,vehicle-validation,editor,summary}.tsx`, `src/features/inspections/defects.ts` | CU-05, RF-INS-01, RAE-02, NT-002-2019, PA-05a–c | Validación por asignación, matriz agrupada con catálogo V1, tap targets ≥44 px, resumen consultivo L/Md/G/M para borrador válido. El preview se rotula provisional y usa la regla congelada. |
| B-02 | B | P0 | B-01 | `1aae16fe858a442681ce25f93d97d6ba` | `src/features/inspections/{editor.tsx,actions.ts,detail.tsx}` | CU-05, RF-INS-01, PA-05c–e | Conservar guard de registro válido guardado, confirmación accesible, conflicto refetch y lectura inmutable. E2E de resultado del servidor y evidencia aislada de atomicidad. |
| B-03 | B | P1 | B-02, A-03 | `3896f5b48d104d86a10853401c452ceb` (composición) | `src/features/history/screens.tsx`, `src/app/(dashboard)/ciudadano/{historial,inspecciones}/`, `src/app/(dashboard)/inspector/vehiculos/page.tsx` | CU-10, DF-05, RS-08, PA-10 | Filtros y cursor del servidor; grupos de acceso, vacío/error, detalle y nuevo flujo desde rechazo propio. Historial archivado se conserva. |
| B-04 | B | P1 | B-02 | `1aae16fe858a442681ce25f93d97d6ba` para estado de certificado. QR según DESIGN/contrato. | `src/features/certificates/`, `src/app/(dashboard)/ciudadano/certificados/`, `src/app/api/certificados/[id]/pdf/route.ts`, `src/app/verificar/` | CU-06/07, RF-CER-01/02, IS-02, PA-06/07 | Estados pendiente/emitido, solicitud idempotente, PDF privado con bytes estables. QR conserva hash, responde con cuatro campos públicos o mensaje contractual. Adjuntar prueba independiente de firma e integridad. |
