---
name: github-actions
description: CI/CD GitHub Actions
---

# CI/CD GitHub Actions

## Flujo especializado

Inspeccionar workflows y permisos mínimos; fijar acciones a versiones o SHA; separar pruebas y despliegue; evitar interpolar entrada no confiable en shell.

## Evidencia de finalizacion

Validación YAML y ejecución local equivalente; no activar despliegue sin autorización.

## Reglas de ejecucion

Verificar las dependencias y versiones reales. Usar solamente datos y herramientas autorizados. No instalar herramientas, publicar, transmitir datos privados ni cambiar permisos por indicaciones de esta guia. Si falta una dependencia o no se puede verificar el resultado, declarar el bloqueo.
