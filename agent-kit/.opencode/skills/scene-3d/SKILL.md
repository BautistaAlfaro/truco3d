---
name: 3D Scene Quality
description: Diseñar y mejorar escena del bar, mesa, cartas, HUD y animaciones de Liar's Truco con React Three Fiber
---

# Calidad visual R3F

1. Analizar `apps/web/src/components`, `apps/web/src/presentation`, `apps/web/src/store` y `GameScene` si existe.
2. Confirmar jerarquía de escena y ubicación de `PresentationDirector`/`presentationBus` antes de modificar.
3. Mantener el POV sentado, legibilidad de la mano y relevancia visual de la mesa.
4. Separar presentación (animaciones y efectos) de estado autoritativo.
5. Evitar geometrías/materiales/texturas nuevos por frame, fugas en listeners y cargas innecesarias de shaders.
6. Priorizar composición (mesa/cartas/avatares) > bar > detalles secundarios. No romper UI móvil.
7. Para Stage 8: proponer una sola zona decorativa por tarea, límites claros y comparación de rendimiento antes/después.
8. Validar typecheck/build y, cuando haya navegador, capturas desde una sesión local. No dar por validada la estética sin verificación.
9. Informar compromisos de calidad visual y GPU, además de archivos cambiados.
