# Cómo asignar tus modelos sin inventar IDs

1. OpenCode V2 `/connect` -> OpenAI -> Sign in with ChatGPT. Acceso a modelos compatibles con esa cuenta y sus límites.
2. OpenCode `/connect` -> OpenCode Go usando la clave específica de Go (si es tu producto adquirido). Si solo tenés Console por consumo, cambia la facturación.
3. OpenCode `/models` -> copiar **literalmente** los IDs válidos (ejemplo conceptual: `proveedor/modelo`, NO usar ese texto literalmente).
4. Agregar un campo `model: id_real` al frontmatter de cada agente que querés asociar a otro proveedor. Si lo omitís, subagente hereda el modelo de la sesión del padre.
5. Gemini: tu suscripción Google AI Pro se conecta a **Gemini CLI** con cuenta Google. Abrilo como agente separado en Orca. Para usar Gemini dentro de OpenCode a través de Google API necesitás comprobar proveedor, API key y cuota separada.

## Reparto sugerido al inicio
- Orchestrator: modelo confiable con suficiente razonamiento (por ejemplo uno de ChatGPT/Codex accesible en la sesión).
- dev-3d: modelo de OpenCode Go o del proveedor que ya pagás.
- dev-backend: mismo modelo que dev-3d al principio; separar solo si aporta valor.
- qa / reviewer: modelo de buena precisión, idealmente distinto del escritor si la cuota lo permite.
- Gemini CLI: sesiones de investigación y diseño, ideal para comparar análisis desde Orca, **sin asumir que OpenCode puede usar tu cuota de Google AI Pro**.

## Cuotas
Cada suscripción o API tiene límites independientes. Tres agentes del mismo proveedor pueden agotar la misma cuota más rápido. Establecer budget/limites en el proveedor donde aplique. No usar un agente recurrente con reintentos ilimitados.
