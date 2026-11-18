---
name: Truco Rules
description: Verificar o implementar reglas del Truco Argentino, envido, pardas, jerarquías y determinismo en game-core
---

# Truco Rules — trabajo sobre el motor puro

1. Leer `packages/game-core/src/truco-rank.ts`, `round-resolver.ts`, `envido.ts`, `engine.ts`, `sanitizer.ts` y sus tests existentes.
2. Confirmar reglas contra el comportamiento implementado y los casos de pruebas. No alterar reglas sin caso concreto que falle.
3. Jerarquía: 1 de espada; 1 de basto; 7 espada; 7 oro; 3; 2; 1 falso; 12; 11; 10; 7 falso; 6; 5; 4.
4. Envido: mismo palo = 20 + las dos cartas más altas (figuras valen 0); de lo contrario mayor carta individual para envido. Revisar mano y casos frontera.
5. Pardas y empate: conservar resolución canónica y crear casos para todas las combinaciones afectadas.
6. Propiedad clave: motor deterministic, sin dependencias de UI, red ni Date/Math.random ocultos no inyectados.
7. Privacidad: los rivales solo deben recibir conteo de cartas, no manos ni mazo.
8. Para una modificación de reglas: test rojo, arreglo mínimo, test verde, typecheck y evaluación de impacto DTO/eventos.
9. Resumen con antes/después, casos de test y evidencia.
