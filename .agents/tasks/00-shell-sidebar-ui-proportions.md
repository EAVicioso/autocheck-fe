---
id: 00-shell-sidebar-ui-proportions
owner: C
status: proposed
---

# Shell, sidebar y proporciones

Referencias de pantalla/HTML en la [auditoría Stitch](../memories/ui-stitch-drift-audit.md). Aplica la [geometría objetivo](../DESIGN.md#shell-y-proporciones-objetivo--ih-01--rs-01--rs-02).

| ID | Owner | Priority | DependsOn | StitchRef | TargetPaths | CU/RF/PA | DoneCriteria |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SHELL-01 | C | P0 | — | `e431bb3b0b464651b56f9e04e7dac8de`, `dd1dba05e503435da645d879513badd2` | `src/components/ui/layout.tsx`, `src/features/identity/{guards,portal-nav}.tsx`, `src/app/(dashboard)/*/layout.tsx`, `src/app/(auth)/layout.tsx`, `src/app/globals.css` | IH-01, RS-01/02, CU-02/08/10/11, PA-02/08/10/11 | Marco alineado, carril centrado, lateral sin solapar cabecera. Menú bajo `lg`, acceso directo y permisos preservados, sin navegación redundante ni scroll de página horizontal. |
| SHELL-02 | C | P0 | SHELL-01 | `2824e329f9d34843bbc4bdbc8d5961db`, `42f39b7b153d4e439a1d2f5aea3a4703`, `93d0019fe55045eaa9d20eaa729e9e95` | `src/components/ui/{layout,stepper,controls,form-field,badge,data-table,statistics}.tsx` | RS-01/02, CU-01/03/05/08, PA-01/03/05/08 | RTL de variantes, paso con `aria-current`, campos/errores legibles, tacto ≥44 px en Inspector y tabla con scroll local. Primitivos adoptables por A/B/C. |
