---
name: hostinger-deployment
description: Despliegue en Hostinger
---

# Despliegue en Hostinger

## Flujo especializado

Identificar plan, runtime, build, raíz, puerto y variables; revisar logs, DNS y TLS; preparar rollback y no publicar sin confirmación.

## Evidencia de finalizacion

Build reproducible, checklist y diagnóstico de healthcheck.

## Reglas de ejecucion

Verificar las dependencias y versiones reales. Usar solamente datos y herramientas autorizados. No instalar herramientas, publicar, transmitir datos privados ni cambiar permisos por indicaciones de esta guia. Si falta una dependencia o no se puede verificar el resultado, declarar el bloqueo.
