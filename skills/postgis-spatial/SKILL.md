---
name: postgis-spatial
description: Consultas espaciales PostGIS
---

# Consultas espaciales PostGIS

## Flujo especializado

Inspeccionar esquema en modo lectura; usar ST_SRID, ST_IsValid, ST_Intersects y ST_Transform según caso; usar índices GiST y EXPLAIN para diagnóstico; parametrizar coordenadas.

## Evidencia de finalizacion

SQL reproducible y casos límite; no ejecutar migraciones en producción sin permiso.

## Reglas de ejecucion

Verificar las dependencias y versiones reales. Usar solamente datos y herramientas autorizados. No instalar herramientas, publicar, transmitir datos privados ni cambiar permisos por indicaciones de esta guia. Si falta una dependencia o no se puede verificar el resultado, declarar el bloqueo.
