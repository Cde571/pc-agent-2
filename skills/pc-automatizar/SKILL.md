---
name: pc-automatizar
description: Automatizar tareas concretas de Windows, navegador, archivos o procesos con observación y permisos antes de acciones críticas.
---

Usa Playwright para páginas web, Windows-MCP para escritorio y Desktop Commander local para archivos y procesos. El navegador de automatización es aislado y no contiene las sesiones personales. El perfil de ChatGPT es exclusivo del puente y no se usa para automatizar otras páginas.

Observa el estado antes de cada acción: snapshot accesible del navegador o Snapshot de Windows. Selecciona la ventana y el control usando esa observación. Después de actuar verifica el cambio visible. Si el foco cambió o el usuario tomó el control, vuelve a observar. No escribas contraseñas ni códigos de acceso; el usuario inicia sesión.

Los clics, escritura, comandos y modificaciones requieren aprobación del motor. Antes de borrar, sobrescribir, terminar procesos, enviar formularios, publicar o cambiar ajustes, muestra la acción y el destino concretos. Si el usuario rechaza, detente; no intentes una herramienta alternativa para eludir el permiso.

Para acciones sobre archivos comprueba la ruta absoluta y conserva el trabajo existente. Para terminar un proceso verifica que sea el proceso de la tarea. Cierra solo ventanas y procesos creados por la automatización. Resume el resultado observado sin afirmar acciones que no se verificaron.
