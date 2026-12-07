# PC Agent 2

Panel local de tareas para Windows con **ChatGPT + Remote Desktop Commander**. Esta versión conserva el modo elegido por el usuario: ChatGPT ejecuta mediante Commander. No inicia OpenCode, Ollama ni un modelo local. Sus instalaciones y configuraciones existentes permanecen disponibles y sin cambios.

## Uso

Abre **PC Agent** desde el escritorio. Escribe la tarea y elige la carpeta. Las skills se sugieren según lo que escribas; también puedes seleccionar hasta doce y usar combinaciones como «Diseñar y probar», «Auditar y corregir» o «Computer use».

**Preparar y abrir ChatGPT** guarda la tarea, adjunta las skills, copia las instrucciones completas y abre ChatGPT con la sesión normal del navegador. Pega el encargo en la conversación. No se incluyen tareas privadas ni credenciales en la URL. No se usa la API de OpenAI, un servicio de pago adicional ni la cuota de Codex para operar el panel.

Usar una cuenta real de ChatGPT conserva sus límites, permisos y dependencia de red. El panel no puede despertar a ChatGPT ni mantenerlo ejecutando en segundo plano. **Solo guardar** deja el encargo listo para después. **Continuar en ChatGPT** vuelve a copiar las instrucciones. También puedes escribir continuaciones desde una tarea seleccionada.

En **Ajustes**, la aceptación automática de encargos es opcional y está desactivada inicialmente. Al activarla, la conexión autenticada de Commander puede entregar tareas ya aprobadas y continuar en el mismo turno de chat. Los permisos para acciones críticas siguen gestionándose en ChatGPT. El panel no puede imponer un aislamiento del sistema operativo a los comandos ejecutados por el conector remoto.

## Historial y skills

Puedes buscar, filtrar y repetir tareas. **Eliminar** las mueve a la papelera. **Limpiar finalizadas** conserva las pendientes y las que están en ejecución. La papelera permite restaurar o borrar definitivamente los registros, después de una confirmación. Estas acciones no borran archivos del proyecto ni capturas guardadas como evidencia.

Las skills seleccionadas se guardan con la tarea y se devuelven al ejecutor al reclamarla. La biblioteca distingue guías instaladas y referencias; una skill no instala sus dependencias ni concede permisos. Se conserva el catálogo de 100 skills y 4 referencias que ya existía y se detectan también los flujos locales básicos.

## Computer use visible

**Ver actividad** muestra los eventos y capturas que el ejecutor adjunta a la tarea. **Ver pantalla en vivo** inicia capturas reales de Windows-MCP cada tres segundos. La imagen en vivo se mantiene solo en memoria y no se envía a ChatGPT ni se guarda. Se borra al detener la vista; cerrar la ventana del panel deja caducar la captura automáticamente.

La vista no concede control del equipo ni demuestra por sí misma que una acción haya ocurrido. Las capturas permanentes de tareas deben guardarse en `%LOCALAPPDATA%\PC-Agent\evidence` y registrarse mediante el CLI. El servidor rechaza imágenes de rutas externas a esa carpeta.

## Instalación y respaldo

La instalación está en `%LOCALAPPDATA%\PC-Agent`. El servidor escucha solo en `127.0.0.1:47821`, con autenticación local, protección CSRF/origen y CSP. No compartas `config/local.json` ni los perfiles del navegador.

`scripts/update-ui.ps1` aplica esta actualización sin modificar la configuración de motores, los proyectos ni el catálogo existente. Antes crea una copia de la aplicación y un respaldo consistente de SQLite en `backups/`. La migración de base de datos agrega columnas; conserva las tareas antiguas. `scripts/stop.ps1` detiene solo el proceso del panel y sus hijos, sin apagar el servicio externo de Commander ni Ollama.

El CLI `scripts/pc-agent.cjs` ofrece `status`, `skills`, `skill ID`, `submit FILE.json`, `claim UUID`, `event UUID FILE.json`, `complete UUID FILE.json`, `fail UUID FILE.json`, `result UUID` y `events UUID`. Consulta `docs/chatgpt-context.txt` para iniciar otra conversación.

## Verificación

`npm test` ejecuta pruebas en una instalación temporal, sin tocar el historial real: skills combinadas y persistencia, reclamación atómica de tareas, protección de tareas activas, papelera/restauración/borrado, conservación de archivos, aceptación automática opcional, autenticación y límites de rutas de capturas, portapapeles y diseño de escritorio/móvil.

También se probó una captura real de Windows-MCP y su eliminación de memoria al detenerla. El envío desde el navegador durante las pruebas usa un destino controlado; no se simula una ejecución completa de una tarea por la cuenta de ChatGPT.

## Snapshot 2.1.0 (2026-12-07)

Incluye el gestor de sesiones y tareas prolongadas, 50 guías propias empaquetadas, manifiesto de 104 entradas (100 skills y 4 referencias), 10 perfiles y catálogo de 21 MCP. En la máquina original se probaron seis MCP; 15 requieren autenticación o dependencias. No se distribuyen credenciales, bases de datos, capturas, modelos ni runtimes. Las guías de terceros se referencian mediante fuentes y hashes, no se redistribuyen. Consulta PUBLICATION-NOTES.md.
