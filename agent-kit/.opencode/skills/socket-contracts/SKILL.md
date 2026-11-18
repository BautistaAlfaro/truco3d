---
name: Socket Contracts
description: Cambiar eventos Socket.io, ACK, reconexión y autorizaciones manteniendo cliente y servidor compatibles
---

# Contratos realtime

1. Leer `packages/shared` antes de tocar eventos. Localizar DTO/Zod y consumidores web/backend.
2. Servidor autoritativo: el cliente propone comandos, no cambios directos al estado.
3. Validar payload, identidad, sala, jugador, turno, permisos y estado antes de ejecutar.
4. Preservar `actionId` e idempotencia; comandos serializados; ACK explícito y manejo de error.
5. En reconexión, usar la estrategia real de `sessionToken` y evitar duplicar acciones.
6. Revisar filtros de mensajes: mano propia, manos ajenas, canal privado de señas del compañero.
7. Si cambia un contrato compartido, planificar secuencialmente: shared -> servidor -> web -> tests.
8. Añadir tests de integración de Socket.io con dos o más usuarios para verificar que información privada nunca aparece en sockets rivales.
9. Registrar compatibilidad, eventos y contrato de aceptación.
