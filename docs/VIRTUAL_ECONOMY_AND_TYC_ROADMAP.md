# Economía Virtual de Circuito Cerrado ("Fichas de Pulpería"), TyC y Roadmap Legal/Técnico (`LT-176`)

> **Aviso importante**: Este documento sintetiza el análisis técnico, regulatorio y de producto para referencia del proyecto. **No constituye asesoramiento legal formal**: antes de habilitar cobros reales en producción, los Términos y Condiciones y el flujo impositivo/comercial deben ser validados por un abogado matriculado en la Provincia de Santa Fe.

---

## 1. Marco Legal Aplicable (Santa Fe, Argentina y Mercado Pago)

Para cobrar paquetes de fichas/monedas virtuales mediante **Mercado Pago** sin infringir la ley provincial ni los términos de la billetera, el diseño debe mantenerse **estrictamente fuera** de la definición de juego de azar o apuesta onerosa:

| Norma / Política | Qué regula / prohíbe | Cómo impacta en Liar's Truco |
| :--- | :--- | :--- |
| **Código Penal Argentino — Art. 301 bis** | Reprime con 3 a 6 años de prisión a quien explote, administre u organice sistemas de captación de apuestas/juegos de azar sin autorización estatal. | Prohíbe cualquier mecanismo donde el jugador apueste dinero o bienes convertibles a dinero sin licencia oficial. |
| **Santa Fe — Ley N.º 14.235 y Decreto 0562/2024** *(+ Ley 11.998 y Ley 14.427)* | Regula los juegos de azar y apuestas en línea bajo control exclusivo de la **Lotería de Santa Fe** (licitación pública, dominios `.bet.ar`). | Sin licencia `.bet.ar`, el juego **no puede** ofrecer apuestas con retorno económico, premios en efectivo ni canje de fichas por pesos. |
| **Mercado Pago — Términos y Condiciones** | Prohíbe usar pasarelas, botones o QR para captar fondos de juegos de azar/apuestas sin licencia oficial; exige coherencia de rubro comercial. | El rubro declarado debe ser **software / entretenimiento digital (bienes digitales no canjeables)**, nunca apuestas ni "cajeros". |
| **Ley 24.240 (Defensa del Consumidor Argentina)** | Exige información clara, precio final en ARS y mecanismo de arrepentimiento (10 días en compras a distancia, salvo excepciones de contenido digital consumido con consentimiento expreso). | Incluir detalle transparente de qué se compra, precio final y política de reembolso/arrepentimiento clara antes de pagar. |

---

## 2. Arquitectura Económica Segura: Circuito Cerrado (*Closed-Loop*)

Modelo equivalente al esquema *free-to-play* con moneda virtual cerrada (como *Zynga Poker* o el circuito oficial declarado en *TrucoChón*):

1. **Compra unidireccional (`ARS -> Fichas`)**: El usuario puede adquirir paquetes de *"Fichas de Pulpería"* (ej. `$5` / packs escalonados) como **licencia de uso de bien digital de entretenimiento** dentro del juego, además de **cosméticos** (`LT-161`).
2. **Cero *Cash-Out* / Cero Canje**:
   - **Prohibido** convertir fichas de vuelta a pesos, cripto, gift cards o premios físicos/monetarios.
   - **Prohibido** el envío/transferencia directa de fichas entre cuentas de jugadores (evita mercados paralelos P2P y lavado/estafas).
3. **Siempre *Free-to-Play* (Anti *Pay-to-Win*)**:
   - Las fichas **nunca** modifican cartas repartidas, RNG ni probabilidades de Truco/Envido.
   - Todo jugador recibe **fichas gratuitas diarias / por partidas** (*faucet* en "El Mostrador") para poder seguir jugando gratis si se queda en cero.
   - Se mantiene intacta la invariante de `LT-061`: `ALLOW_REAL_MONEY_WAGERING = false`.

---

## 3. Borrador Base de Términos y Condiciones (TyC) para Revisión Legal

Puntos obligatorios a incluir en `/terminos` y aceptar antes de la primera compra:

1. **Naturaleza de las Fichas Virtuales**: Las *"Fichas de Pulpería"* son elementos digitales de entretenimiento licenciados para uso exclusivo dentro de *Liar's Truco*. **No constituyen dinero electrónico, divisa, título valor ni crédito exigible.**
2. **Inexistencia de Valor Monetario y Prohibición de Retiro**: Las fichas **carecen de valor monetario real** fuera de la plataforma. No existe ningún mecanismo oficial de retiro, reembolso en efectivo, recompra ni canje por dinero o bienes fuera del juego.
3. **Prohibición de Transferencia y Venta Externa (P2P)**: Queda estrictamente prohibido vender, subastar, transferir o intercambiar cuentas o fichas con terceros fuera de la plataforma. La plataforma no participa, no avala ni responde por acuerdos privados entre usuarios, y podrá suspender cuentas involucradas en reventa o fraude.
4. **Edad Mínima (+18)**: El acceso a compras dentro de la aplicación está reservado a personas mayores de 18 años con capacidad legal para contratar.
5. **Política de Pagos y Consumidor**: Las compras se procesan vía Mercado Pago en moneda local; una vez acreditadas e iniciada la disponibilidad del bien digital en la cuenta, se aplican las condiciones informadas en pantalla conforme normativa vigente.
6. **Derecho de Modificación y Moderación**: La plataforma puede ajustar costos de mesas virtuales, otorgar bonos gratuitos y aplicar sanciones ante trampas (*collusion* en 2v2, bots no autorizados o abuso).

---

## 4. Roadmap Técnico & Operativo para Habilitarlo Sin Problemas

### Fase 1 — Validación Legal, Fiscal y Alta Comercial (Bloqueante previo a cobrar)
- [ ] Revisión y firma de los TyC (`/terminos` y `/privacidad`) por abogado especialista en derecho digital/regulatorio en Santa Fe.
- [ ] Encuadre fiscal (AFIP/ARCA + API Santa Fe) bajo actividad de **servicios/software de entretenimiento digital** y facturación electrónica automática para compras en Mercado Pago.
- [ ] Verificación de cuenta de Mercado Pago vendedor con rubro alineado a entretenimiento digital (sin referencias a apuestas/casino).

### Fase 2 — Ledger Autoritativo en Servidor & Base de Datos (`apps/server` + PostgreSQL)
- [ ] Requiere autenticación persistente (`LT-108` / `LT-125` migrado a DB real, no solo `localStorage`).
- [ ] Crear tabla `wallet_ledger` (inmutable, *append-only*) y `payment_orders` con estado (`PENDING`, `APPROVED`, `REJECTED`, `REFUNDED`).
- [ ] Integrar **Mercado Pago Checkout Pro** + endpoint webhook `POST /api/payments/mercadopago/webhook`:
  - Validar firma criptográfica (`x-signature` + `x-request-id` de Mercado Pago) y consultar estado real del pago contra la API de MP antes de acreditar.
  - Garantizar **idempotencia estricta** por `mp_payment_id` (evita acreditaciones duplicadas por reintentos del webhook).
- [ ] Implementar *faucet* diario gratuito (ej. bonus cada 24h en El Mostrador) y asientos de mesa por entrada virtual en `GameRoom` con descuento/premio atómico en servidor (0 lógica de saldo en el cliente).
- [ ] **No implementar** comandos ni endpoints de transferencia P2P de saldo entre usuarios ni retiro de fondos.

### Fase 3 — Integración Diegética en Cliente (`apps/web`)
- [ ] Conectar la tienda en **El Mostrador** (`LT-175`) para comprar paquetes de fichas y cosméticos (`LT-161`).
- [ ] Mostrar historial claro de movimientos (compras, bonus diarios, entradas a mesas) y pantalla de aceptación explícita de TyC (+18 / "sin valor monetario ni retiro") antes del checkout.
- [ ] Mantener siempre mesas gratuitas ("Mesas de Práctica / Libres") separadas de las mesas con fichas virtuales y `El Reservado` por rango/fichas.

### Fase 4 — Seguridad, Anti-Colusión y Auditoría Pre-Lanzamiento
- [ ] Detección básica de *chip-dumping* / colusión (ej. alertas si dos cuentas se enfrentan repetidamente abandonando manos para pasarse fichas virtuales).
- [ ] Tests de integración en `apps/server`: replay de webhook idempotente, firma inválida rechazada (`401`), saldo insuficiente rechazado antes de sentarse, y cero fugas de datos privados.
- [ ] Auditoría final de cumplimiento antes de activar el feature flag `VIRTUAL_STORE_ENABLED=true`.
