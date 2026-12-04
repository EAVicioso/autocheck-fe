# API, contratos y Zod

Usa [API_CONTRACT.md](../API_CONTRACT.md) para DTO, códigos y capacidades. Genera `src/shared/api/contract.generated.ts` con `npm run contract:generate` cuando el alcance incluya sincronizar el derivado y comprueba con `npm run contract:check`. El generador incluye la huella del documento completo.

Usa `src/shared/api/client.ts`, la frontera server/BFF, Bearer solo para el backend y cancelación. Diferencia auth de transporte, auth de aplicación, 403, 409, 429 y red. Mantén `Problem Details`, campos, `Retry-After` y cursores opacos. Usa `Idempotency-Key` en los endpoints documentados de retención/pago y mutaciones anexas. Conserva bytes, ruta y clave en resultado incierto. El webhook HMAC queda entre servicios. Maneja 204 sin cuerpo y PDF como bytes.

Co-localiza validaciones Zod y conecta RHF con `zodResolver` y `FormField`. Mantén separado el esquema de login. Remapea PascalCase e índices de validación del servidor.

Valida los enums de asistencia en [contract.ts](../../src/features/assistance/contract.ts). Consulta la [memoria de dominio](../memories/domain-invariants-srs-backend.md) para límites de identidad, retención y asistencia.
