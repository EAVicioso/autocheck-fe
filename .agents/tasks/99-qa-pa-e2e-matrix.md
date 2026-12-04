---
id: 99-qa-pa-e2e-matrix
owner: ALL
status: proposed
---

# QA · PA-01–13

| ID | Owner | Priority | DependsOn | StitchRef | TargetPaths | CU/RF/PA | DoneCriteria |
| --- | --- | --- | --- | --- | --- | --- | --- |
| QA-01 | A | P0 | A-01–04 | Registros de A-01–04 | `e2e/{auth-rbac,citizen,appointments-payment}.spec.ts`, pruebas co-localizadas | CU-01–04, PA-01–04, IC-03 | Cubre escenarios A abajo y correlaciona Broadcast, relectura REST y cambio visible. |
| QA-02 | B | P0 | B-01–04 | Registros de B-01–04 | `e2e/inspection-certificate.spec.ts`, pruebas co-localizadas | CU-05–07/10, PA-05–07/10 | Cubre escenarios B abajo, firma offline y guardias del editor. |
| QA-03 | C | P0 | SHELL-01–02, C-01–04 | Registros de SHELL y C | `e2e/{administration-portal,dashboard-audit-chatbot,section-c,portal-navigation}.spec.ts`, pruebas co-localizadas | CU-08/09/11–13, PA-08/09/11–13 | Cubre escenarios C abajo y geometría accesible para los tres portales. |

## Criterios de aceptación

Los archivos citados son puntos de ampliación. Acreditar resultados con versión/SHA, caso PA y datos DT, entorno y artefacto. Usar fixtures existentes de [SRS](../../e2e/fixtures/srs.ts) y [guía CI](../skills/testing-e2e-ci.md). Separar navegador, HTTP .NET, proveedor alojado y rendimiento RS-08.

| PA / DT | Owner | Criterios y evidencia mínima |
| --- | --- | --- |
| PA-01a–b / DT-01 | A | E2E alta y login; RTL por paso, contraseña corta/sin número y 409 duplicado sin segunda cuenta. Verificar estado pendiente/activo. |
| PA-02a–d / DT-02 | A+C | E2E login/guard; HTTP con reloj en 59:59/60:00 y 14:59/15:00, quinto fallo 401, bloqueo 429 con clave correcta, reset de fallos con éxito y recuperación que conserva bloqueo. GET/refresh/poll no amplían sesión. |
| PA-03a–e / DT-03 | A | HTTP dos titulares y una retención; 409 perdedor. Aprobación 299 s, adquisición competidora a 300 s y replay con mismo plazo; cancelar futura y rechazar iniciada. E2E con expiración visual y refetch de Broadcast. |
| PA-04a–d / DT-04 | A | HTTP duplicado en aprobación y cancelación, rechazo/error libera y aprobación 300/301 s revierte una vez sin desplazar nuevo titular; E2E de estados y recuperación de envío incierto. |
| PA-05a–e / DT-05 | B+C | RTL preview y cierre habilitado tras registro guardado. HTTP tuplas de V1, L=4 con M=3/4 entre dos inicios, registros inválidos y edición cerrada rechazados. Backend aislado con fallo inducido verifica rollback. |
| PA-06a–d / DT-06 | B | PDF privado firmado, negativa por rechazo o titular ajeno, reintento con mismo ID y bytes idénticos. Perfil RS-08 con 20 emisiones individuales <10 s y evidencia por PDF. |
| PA-07a–d / DT-07 | B | E2E público muestra cuatro campos y mensajes 404/409; verificar hash canónico alterado y firma offline con original/copia alterada, sin red. |
| PA-08a–d / DT-08 | C | HTTP medianoche 23:59:59/00:00:00 local, totales 8/2 y vacío, 19/20/21 sobre 21 y secuencia incompleta de 20. Ventana cruzada, idempotencia, scope y plazo diario. E2E de filtros, checkpoint, alertas y permiso. |
| PA-09a–d / DT-09 | C | HTTP respuestas válidas, insuficiente y fuera de alcance, vacío/2001 → 400 sin proveedor, desconexión/JSON inválido/timeout → 503 exacto <3 s. E2E drawer, foco y reintento explícito. |
| PA-10a–b / DT-10 | B | E2E propietario/inspector asignado/ajeno, filtros y cursor. RS-08: 10.000 inspecciones, ≤20 ítems/100 KiB por página, rampa de 100 usuarios en 60 s y 5 min sostenidos con pausa 1 s. p95 <3 s y <1 % fallos con perfil y resultados adjuntos. |
| PA-11a–b / DT-11 | C | E2E cambia/retira permisos y aplica alcance al volver a entrar. HTTP confirma auditoría y deniega gestión directa a un actor sin permiso, sin cambios parciales. |
| PA-12a–c / DT-12 | C+A | Dos rampas admiten dos citas en paralelo. Cambios de horario/desactivación preservan compromisos o devuelven 409. Denegar modificación directa sin permiso. |
| PA-13a–b / DT-13 | C | Eventos críticos conservan actor/proceso, fecha, operación, entidad, resultado y correlación. Verificar sanitización, inmutabilidad y denegación al acceso directo. |

## Evidencia visual

- Capturas de ruta y estado a 390/768/1024/1440 px. Medir diferencia entre gutters del carril principal, ancho del sidebar, desbordamiento del documento y tamaño de controles táctiles. Vincular captura con pantalla y HTML del [inventario Stitch](../skills/stitch-mcp-workflow.md#inventario).
- Chromium de escritorio, WebKit móvil y Chromium táctil según [CI](../skills/testing-e2e-ci.md). Registrar navegación Tab/Shift+Tab, Escape, retorno de foco, contraste AA, zoom 200 % y etiquetas largas. Validar que el elemento activo siga visible.
- Para IC-03, distinguir mock HTTP, trama WebSocket alojada y E2E del flujo. Completar con datos sintéticos y dos titulares en entorno aislado, comparar centros A/B, corte/reconexión, expiración y mutaciones de la matriz del backend `ic-03-broadcast-2026-11-29.md`.
