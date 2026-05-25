-- Indexes de performance para Fomistock
-- Correr en Supabase SQL Editor (Dashboard → SQL → New query → paste → Run)
--
-- Motivación: los endpoints del dashboard (kpis, sales-timeseries,
-- category-distribution, top-products, critical-debts) filtran ventas por
-- rango de fecha y resuelven N+1 contra abonos y venta_producto. Sin
-- indexes, Postgres hace full scan. Con ~100 ventas/día crece a ~36k filas
-- al año y los queries empiezan a doler.
--
-- Los CREATE INDEX IF NOT EXISTS son idempotentes y seguros de re-correr.
-- A escala actual (< 1000 rows) son instantáneos.

-- 1. Ventas por fecha (hot path del dashboard)
CREATE INDEX IF NOT EXISTS idx_venta_fecha ON venta (fecha DESC);

-- 2. Ventas a crédito por fecha (computeSaldoPendienteGlobal, getCriticalDebts, getAdeudos)
CREATE INDEX IF NOT EXISTS idx_venta_tipo_pago_fecha ON venta (tipo_pago, fecha DESC)
  WHERE tipo_pago = 'A';

-- 3. Ventas por cliente + fecha (list de ventas filtrada por cliente)
CREATE INDEX IF NOT EXISTS idx_venta_cliente_fecha ON venta (id_cliente, fecha DESC);

-- 4. Abonos por venta (se usa con .in(id_venta, [...]) en 4 servicios distintos)
CREATE INDEX IF NOT EXISTS idx_abonos_id_venta ON abonos (id_venta);

-- 5. Venta_producto por venta (dashboard: top-products, category-distribution)
CREATE INDEX IF NOT EXISTS idx_venta_producto_id_venta ON venta_producto (id_venta);

-- 6. Venta_producto por producto (cuando filtres reverso)
CREATE INDEX IF NOT EXISTS idx_venta_producto_id_producto ON venta_producto (id_producto);

-- 7. Stock bajo visible (dashboard KPI)
CREATE INDEX IF NOT EXISTS idx_producto_stock_visible ON producto (stock)
  WHERE oculto = false;

-- 8. Búsqueda de clientes (trigram) — requiere pg_trgm
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_cliente_nombre_trgm ON cliente USING gin (nombre gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_cliente_telefono_trgm ON cliente USING gin (telefono gin_trgm_ops);

-- 9. Subtablas de producto por id_producto (joins del catálogo)
CREATE INDEX IF NOT EXISTS idx_foami_id_producto ON foami (id_producto);
CREATE INDEX IF NOT EXISTS idx_libro_id_producto ON libro (id_producto);
CREATE INDEX IF NOT EXISTS idx_didactico_id_producto ON didactico (id_producto);

-- Verificación: listar todos los indexes creados en estas tablas
-- SELECT tablename, indexname FROM pg_indexes
--   WHERE schemaname = 'public'
--     AND tablename IN ('venta', 'abonos', 'venta_producto', 'producto', 'cliente', 'foami', 'libro', 'didactico')
--   ORDER BY tablename, indexname;
