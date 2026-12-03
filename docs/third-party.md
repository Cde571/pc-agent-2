# Componentes y fuentes

El código propio de PC Agent se distribuye bajo MIT. Cada dependencia conserva su licencia original en la instalación.

- OpenCode: https://github.com/anomalyco/opencode (MIT). Se usa su servidor y su motor de permisos; PC Agent aporta la interfaz local.
- Ollama: https://github.com/ollama/ollama (MIT). Servicio previamente instalado, con modelo local agregado.
- Qwen 3.5: https://ollama.com/library/qwen3.5:4b (Apache 2.0 en la ficha del modelo).
- Windows-MCP: https://github.com/CursorTouch/Windows-MCP (MIT).
- Playwright y Playwright MCP: https://github.com/microsoft/playwright y https://github.com/microsoft/playwright-mcp (Apache 2.0).
- Desktop Commander MCP local: https://github.com/wonderwhy-er/DesktopCommanderMCP (MIT).
- Remote Desktop Commander: https://github.com/desktop-commander/remote-desktop-commander . Su servicio hospedado es externo y no es de código abierto. Es opcional para el motor local; se reutiliza para conectar la cuenta real de ChatGPT a petición del usuario.
- MCP SDK: https://github.com/modelcontextprotocol/typescript-sdk (MIT).
- Node.js, Python y uv conservan sus licencias de distribución.

No se utiliza el SDK, las credenciales ni los procesos de Codex para el funcionamiento de PC Agent.
