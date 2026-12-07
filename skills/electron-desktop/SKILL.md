---
name: electron-desktop
description: Aplicaciones Electron
---

# Aplicaciones Electron

## Flujo especializado

Separar main, preload y renderer; usar contextIsolation, sandbox e IPC con validación; no exponer Node al contenido web; revisar empaquetado y actualizaciones.

## Evidencia de finalizacion

Prueba de arranque, IPC y permisos mínimos.

## Reglas de ejecucion

Verificar las dependencias y versiones reales. Usar solamente datos y herramientas autorizados. No instalar herramientas, publicar, transmitir datos privados ni cambiar permisos por indicaciones de esta guia. Si falta una dependencia o no se puede verificar el resultado, declarar el bloqueo.
