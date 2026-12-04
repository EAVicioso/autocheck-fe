# Design System y accesibilidad

Usa los primitivos de `src/components/ui/` en páginas, layouts y features. Antes de agregar una variante, revisa el catálogo y extiende el primitivo genérico con una prueba co-localizada. Usa los tokens de `src/app/globals.css` para colores, radios, sombras, espaciado y tipografía. Prohíbe hexadecimales y valores arbitrarios en `src/features/` y `src/app/` fuera del archivo de tokens.

- RS-02 e IU-02. Usa controles nativos, etiqueta visible programática, foco visible, navegación por teclado y texto además del color. Valida contraste WCAG AA. Usa `Button size="touch"` en Inspector.
- LEG-05 y EE-06. Incluye `AcademicDisclaimerBanner` en `AppShell` y `QrVerificationCard`. Identifica el prototipo académico y la ausencia de validez legal u oficial ante INTRANT.
- Aplica [layout y proporciones](../DESIGN.md), [deriva observada](../memories/ui-stitch-drift-audit.md) y [criterios de aceptación](../tasks/99-qa-pa-e2e-matrix.md) para QR, tablas, métricas y tacto.
- Las correcciones de accesibilidad son intencionales. Comprueba los tokens de estado con texto y contraste, y registra el cambio frente a Stitch.

[Protocolo e inventario de Stitch](stitch-mcp-workflow.md)
