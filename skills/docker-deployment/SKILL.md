---
name: docker-deployment
description: Contenedores Docker
---

# Contenedores Docker

## Flujo especializado

Leer Dockerfile, lockfiles y compose; usar usuario sin privilegios, imágenes fijadas, healthchecks y volúmenes; no exponer secretos.

## Evidencia de finalizacion

Build, healthcheck y plan de rollback; despliegue solo autorizado.

## Reglas de ejecucion

Verificar las dependencias y versiones reales. Usar solamente datos y herramientas autorizados. No instalar herramientas, publicar, transmitir datos privados ni cambiar permisos por indicaciones de esta guia. Si falta una dependencia o no se puede verificar el resultado, declarar el bloqueo.
