# Cambios en Remote Procedure Calls (RPCs)

## `create_product_with_subtable` — Corrección de tipo de retorno (Sprint 4)

**Fecha**: 2026-03-14
**Cambio**: `RETURNS void` → `RETURNS bigint`

La función ahora retorna `new_product_id` (el `id_producto` de la fila creada).
Esto es necesario para el flujo de creación de producto: crear producto → obtener ID → subir imagen a `{id}/{archivo}` → actualizar columna `imagen`.

**También se cambió el tipo de variable**: `new_product_id int` → `new_product_id bigint` para coincidir con el tipo de la columna `id_producto`.

La función se eliminó y recreó porque PostgreSQL no permite cambiar el tipo de retorno por alguna razon con `CREATE OR REPLACE`.
