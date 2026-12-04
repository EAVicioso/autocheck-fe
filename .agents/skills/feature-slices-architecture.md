# Arquitectura frontend modular por feature

Vertical Slice Architecture se aplica al backend .NET. En el frontend, co-localiza vista, esquema Zod, adaptador y pruebas bajo `src/features/{feature}/`. Mantén `src/app/` delgado. Usa Server Components por defecto y fronteras Client explícitas para estado e interacción. Conserva infraestructura existente en `src/shared/`; `src/core/` aloja infraestructura transversal a cargo de C.

- Consulta la [asignación por requisito](../memories/traceability-matrix.md) antes de mover responsabilidades entre features.
- Resuelve interacción y presentación en la feature. Conserva integración y secretos en la capa server/BFF. Reutiliza los [primitivos compartidos](ui-design-system.md) y el [cliente HTTP](api-zod-contracts.md).
- Aplica [invariantes de dominio](../memories/domain-invariants-srs-backend.md) y [secuencias de integración](../BACKEND_CONTEXT_TRANSFER.md#flujos-de-extremo-a-extremo).
