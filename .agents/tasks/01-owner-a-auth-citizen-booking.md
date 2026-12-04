---
id: 01-owner-a-auth-citizen-booking
owner: A
status: proposed
---

# Identidad, ciudadano y reserva

Usar [invariantes](../memories/domain-invariants-srs-backend.md) y [referencias de pantalla](../memories/ui-stitch-drift-audit.md). Coordinar con C cualquier cambio a la sesión compartida y con B los enlaces a historial/inspecciones.

| ID | Owner | Priority | DependsOn | StitchRef | TargetPaths | CU/RF/PA | DoneCriteria |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | A | P1 | SHELL-02 | `654f5d06e389466d8ef3f703fd68efc2`, `2824e329f9d34843bbc4bdbc8d5961db`, `094ba93dac514dc7b469519b53846ef3`, `ab424e8a921d4732b7f50dd8a41661e2`, `50341d1c91ab43dc9df8122aff50cc32` | `src/app/(auth)/{registro,login,sesion-expirada}/page.tsx`, `src/features/identity/{identity-form.tsx,schemas.ts}` | CU-01/02, IS-01/04, RS-09–11, PA-01/02 | Alta por pasos con atrás/continuar y validación por sección, estados de confirmación o acceso. Login conserva un envío de credenciales, distingue 401, 429 de bloqueo/cuota y expiración de sesión. Prueba recuperación con bloqueo. |
| A-02 | A | P1 | SHELL-02 | `e431bb3b0b464651b56f9e04e7dac8de`, `4d595f09692d49898db0ad2a60aab4f2`, `6b402c2cf9e441a7ae8f7c76e9c12e86` | `src/features/{citizen,vehicles}/`, `src/app/(dashboard)/ciudadano/{perfil,vehiculos}/` | IU-01, CU-01/03, PA-01/03 | Perfil y vehículos mantienen estados de lista, detalle y edición. El vehículo activo elegido pasa al flujo de cita; accesos a historial/PDF se validan con B. |
| A-03 | A | P0 | SHELL-02 | `de18e30f903c44e9853b02de2e0107b3`, `3f1eb7ee825143188b7bc54ba37fe0e9`, `a8b1249ea74d4fbdb2ce36b7bacda76e` | `src/features/appointments/{booking-form,screens}.tsx`, `src/features/availability/realtime.ts`, `src/features/availability/use-availability-updates.ts`, `src/app/api/availability/[centroId]/route.ts` | CU-03, RF-CIT-01–03, IC-03, PA-03 | Vehículo/centro → fecha/rampa → revisión. Seleccionar conserva bloque libre. Un Broadcast válido reconsulta y limpia selecciones obsoletas; A y B se aíslan por centro. Conflicto 409 permite volver al horario sin perder vehículo/centro. |
| A-04 | A | P0 | A-03 | `42f39b7b153d4e439a1d2f5aea3a4703`, `4e7a8f18818840eb8f4012ea8e47a39d`, `6e4d1551936d493c9eb3e4fe4fdf90b6` | `src/features/payments/{status.tsx,page.tsx,route.ts}`, `src/features/appointments/payment-confirmation.tsx`, `src/app/(dashboard)/ciudadano/pagos/[id]/page.tsx` | CU-03/04, RF-CIT-01–03, IS-03, PA-03/04 | Checkout sandbox conserva clave y payload tras recarga incierta, cuenta regresiva por `expiraUtc`, estados terminales y enlace a cita tras GET válido. Abandono/cancelación y reversiones según PA. |
