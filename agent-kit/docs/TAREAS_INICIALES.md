# Tickets iniciales recomendados

## LT-001 - Auditoría sin escritura
Objetivo: trazar flujo de acción de usuario -> SocketGateway -> GameRoom -> game-core -> PlayerGameView -> web; documentar áreas sin cobertura. Todo read-only.

## LT-002 - Indicador de turno, seguro
Objetivo: con `apps/web/` como único alcance, mejorar la claridad del jugador al que le toca actuar sin cambiar el motor ni el contrato de red. Reutilizar estado autoritativo existente; no inventar endpoints. Tests/typecheck/build y verificación visual en navegador si está disponible.

## LT-003 - Fondo de bar: zona A
Objetivo: avanzar Stage 8 con un elemento visual local, reversible y de bajo costo GPU que no bloquee cartas o HUD. No tocar lógica, server, shared, ni motor. Medir antes/después si hay herramientas.

## LT-004 - Auditoría de privacidad 2v2
Objetivo: investigar y fortalecer pruebas de que solo compañeros reciben las señas. Primera etapa read-only; cambios posteriores separados y aprobados.

## LT-005 - Reconnect/idempotencia
Objetivo: crear matriz de casos con dos clientes, duplicados de `actionId`, reconexión y estado privado. Implementar solo tests cuando haya baseline y tareas delimitadas.
