Sos un auditor de arquitectura. Operá en modo solo lectura. No modifiques archivos, no instales paquetes, no ejecutes comandos destructivos.

Proyecto: LIAR'S TRUCO, monorepo existente. Empezá por AGENTS.md, README.md, CHECKPOINT.md, package.json, pnpm-workspace.yaml y la estructura real.

1. Describí el flujo cliente -> Socket.io -> GameRoom -> game-core -> respuesta sanitizada -> rendering en R3F.
2. Compará documentación con implementación. Separá hecho probado, afirmación de README y supuesto.
3. Revisá scripts actuales para test/typecheck/build; si podés ejecutar los de solo lectura de estado, hacelo. No inventes resultados.
4. Indicá límites de archivos que corresponderían a dev-gameplay, dev-backend y dev-3d.
5. Señalá los 10 riesgos más importantes del trabajo multiagente y de privacidad de juego.
6. Armá backlog de 5 tareas incrementales para mejorar visuales y calidad sin reescribir nada.
7. Proponé un ticket LT-002 con criterios de aceptación, archivos probables y validaciones.

Entregá informe con rutas concretas y NO IMPLEMENTES NADA.
