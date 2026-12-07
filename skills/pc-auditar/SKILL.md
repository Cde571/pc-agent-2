---
name: pc-auditar
description: Revisar código o configuraciones con evidencia de errores, impacto y ubicación, sin aplicar cambios.
---

Delimita el proyecto y lee sus instrucciones. Inspecciona los cambios y sus llamadores. Busca problemas reproducibles de comportamiento, pérdida de datos, validación de entradas y manejo de errores.

No modifiques archivos durante la auditoría. Ejecuta verificaciones que no alteren datos del usuario; si un comando puede producir efectos, describe su propósito al pedir el permiso del motor.

Cada hallazgo debe incluir severidad, archivo y línea, el caso que lo dispara, impacto y evidencia. Separa hechos verificados de sospechas. Si no encuentras problemas demostrables, indícalo con los límites de lo revisado. Evita presentar preferencias de estilo como defectos.
