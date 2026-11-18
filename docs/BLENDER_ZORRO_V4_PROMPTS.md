# Don Renzo V4 & Pulpería Props — Guía y Prompts de Blender (`LT-069`..`LT-073`)

> Documento de referencia para las mejoras futuras de Blender, props de mesa, alineación silla–mesa y estética gaucha/compadrito de Don Renzo.

---

## 1. Correcciones Geométricas y Colisiones (`LT-070` & `LT-072`)

1. **Piernas y silla (Clipping)**: Subir pelvis/cadera o rotar muslos levemente hacia arriba para que apoyen sobre el asiento de madera sin atravesarlo.
2. **Orejas y sombrero**: Bajar el sombrero para calce natural en la coronilla y abrir dos orificios con borde cosido para que pasen las orejas sin intersección.
3. **Distancia silla–mesa**: Acercar la silla al borde de la mesa para que los antebrazos descansen naturalmente cerca del borde acolchado al sostener las cartas.
4. **Cola**: Dar curvatura lateral o salida por el hueco inferior entre asiento y respaldo (cero clipping con madera).
5. **Manos y dedos**: Redondear falanges, sumar pulgar oponible claro, mano izquierda en abanico/pinza para 3 cartas de Truco y derecha lista para tirar carta o hacer señas.
6. **Articulaciones**: Suavizar codos y hombros; manga remangada con doblez con volumen y torso menos cilíndrico.
7. **Cabeza y expresión**: Engrosar mandíbula inferior y trufa (nariz); marcar cejas y volumen de párpados para gestos de mentira/truco.

---

## 2. Vestimenta Criolla y Storytelling (`LT-073`)

- Separar chaleco, camisa y pañuelo como mallas independientes con grosor (`Solidify`) y pliegues de tensión en codos, abdomen sentado y cuello.
- Cambiar corbata genérica por **pañuelo al cuello con rastra/anillo**, **faja en la cintura**, costuras en el ala del **chambergo/sombrero de paño**, y detalle de **escarbadientes en la comisura**.

---

## 3. Prompts de Referencia (Texturizado / Concept Art / 3D IA)

### Opción A — Referencia Visual / Concept Art (Image-to-Image)
```text
3D stylized character render in the dark, gritty, atmospheric style of Liar's Bar, anthropomorphic cunning red fox sitting at a round wooden card table playing Argentine Truco. Wearing a worn felt gaucho fedora hat with ear holes, rolled-up white linen shirt with folded sleeves, dark leather vest with brass buttons, and a patterned neck scarf. Expressive sly facial expression, narrowed eyes, subtle smirk, textured fur on cheeks and ears. Natural sitting posture resting forearms near the table edge, detailed hands with articulated fingers. On the table: a green glass wine bottle, a short glass with Fernet and cola, and a small white ceramic ashtray with a cigarette. Moody overhead tavern lighting, volumetric dust, high-detail PBR textures, Unreal Engine 5 / Blender Cycles render, 8k resolution.
```

### Opción B — Asistencia 3D / Retopología / Texturizado (Meshy, Tripo, Rodin o Substance)
```text
Stylized anthropomorphic fox card player, roguish Argentine gaucho aesthetic. Detailed fur clumps around the cheeks, neck, and ears. Worn fabric textures: wrinkled cotton rolled-up sleeves, distressed suede vest, woven neckerchief, and weathered felt hat with stitched brim. Clean quad topology, separated clothing layers with realistic thickness and folds, articulated five-fingered hands posed for holding playing cards, expressive eyelids and brow ridge for facial blendshapes. PBR materials with roughness and normal maps.
```
