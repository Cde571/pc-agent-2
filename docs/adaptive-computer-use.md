# Adaptive Computer Use — hoja de ruta 3.0

Fecha: 2026-12-07. Estado: investigación y pruebas parciales. No es una versión instalada.

## Base comprobada

- 100 skills disponibles, 4 referencias y 10 perfiles. El repositorio contiene las guías propias y referencias externas según las notas de publicación.
- El 7 de diciembre, `npm run test:mcp` terminó con código 0: gestor de sesión, pausa ante interrupción, tareas prolongadas, cancelación y recuperación sin repetir acciones inciertas.
- El servidor Windows-MCP instalado expuso App, Snapshot, Screenshot, ControlStatus, DisplayInventory, Click, Move, Type, Scroll, Shortcut, Wait, WaitFor, MultiSelect, MultiEdit y Clipboard, entre otras herramientas. La exposición no significa que estén autorizadas o probadas individualmente en el panel.

## Prueba de Paint

- Apertura de Paint y reconocimiento de la interfaz.
- 11 arrastres de 0,45 s: casco, mástil y dos velas; tiempo total 29,67 s.
- 8 arrastres adicionales: divisiones del casco y de las velas y bandera; tiempo total 30,39 s.
- Detección del cambio de tamaño de ventana y detención de coordenadas obsoletas.
- Una pulsación sostenida aplicó color rojo a la bandera; otros rellenos no se verificaron. El dibujo quedó parcialmente coloreado. No se produjo un modelo 3D editable.
- Las capturas completas se conservan localmente y no se publican por privacidad.

## Propuesta de evolución

Reducir capturas redundantes, conservar comprobación de foco, permisos y cancelación, usar coordenadas relativas ancladas a regiones verificadas, y comprobar el resultado visual de cada fase. El manejo de aplicaciones debe respetar el mecanismo de control y las restricciones del MCP. No se han instalado las siguientes capacidades ni se han modificado las protecciones.

Modos previstos: preciso, normal, adaptativo y turbo; la velocidad y el tamaño de cada lote deberán validarse en pruebas controladas. No existe una mejora de rendimiento demostrada para esta propuesta.

### Skills previstas (15)

- pc-motor-engine
- pc-fast-execution
- pc-visual-perception
- pc-adaptive-coordinates
- pc-freehand-drawing
- pc-precision-mouse
- pc-keyboard-mastery
- pc-visual-feedback
- pc-demonstration-learning
- pc-macro-builder
- pc-application-memory
- pc-3d-manipulation
- pc-video-editing
- pc-window-management
- pc-action-recovery

Meta: 115 skills disponibles tras implementación y verificación, no 115 actualmente.

### Referencias externas para evaluación

- Microsoft UFO: https://github.com/microsoft/UFO
- Windows-MCP: https://github.com/CursorTouch/Windows-MCP
- pywinauto: https://github.com/pywinauto/pywinauto
- Microsoft WinApp CLI: https://github.com/microsoft/winappCli

Referencias de investigación; no representan dependencias instaladas ni código incorporado. Revisar licencias, permisos, compatibilidad y pruebas antes de cualquier integración.

## Criterios de aceptación

- Pruebas unitarias de límites, foco, interrupción, cancelación y recuperación.
- Pruebas de interfaz con consentimiento y verificación visual.
- Comparar tiempos con la línea base de Paint y comunicar errores.
- Documentar disponibilidad de cada herramienta sin ampliar permisos automáticamente.
- Mantener secretos, sesiones, evidencias privadas, bases de datos y archivos de usuario fuera del repositorio.

## Bloqueo observado

La escritura del instalador de la propuesta fue bloqueada por los controles de seguridad de la plataforma. Los archivos del motor, las pruebas nuevas y el instalador no existen en la instalación local. Las 15 skills y el motor adaptativo quedan sin implementar. El sistema existente conserva sus pruebas aprobadas.
