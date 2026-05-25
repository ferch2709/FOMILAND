const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const {
  getKpis,
  getSalesTimeSeries,
  getCategoryDistribution,
  getTopProducts,
  getCriticalDebts,
} = require('../services/dashboard.service');

const router = express.Router();

/**
 * @swagger
 * /api/dashboard/kpis:
 *   get:
 *     tags: [Dashboard]
 *     summary: KPIs principales del negocio
 *     parameters:
 *       - in: query
 *         name: days
 *         schema: { type: integer, default: 30, minimum: 1, maximum: 365 }
 *         description: Rango de días a considerar
 *     responses:
 *       200:
 *         description: KPIs (ventas totales, tickets, clientes nuevos, etc.)
 */
router.get(
  '/kpis',
  asyncHandler(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const data = await getKpis({ days });
    res.json({ data });
  }),
);

/**
 * @swagger
 * /api/dashboard/sales-timeseries:
 *   get:
 *     tags: [Dashboard]
 *     summary: Serie de tiempo de ventas por día
 *     parameters:
 *       - in: query
 *         name: days
 *         schema: { type: integer, default: 30, minimum: 1, maximum: 180 }
 *     responses:
 *       200:
 *         description: Array de puntos con fecha y monto de ventas
 */
router.get(
  '/sales-timeseries',
  asyncHandler(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 180);
    const series = await getSalesTimeSeries(days);
    res.json({ data: series });
  }),
);

/**
 * @swagger
 * /api/dashboard/category-distribution:
 *   get:
 *     tags: [Dashboard]
 *     summary: Distribución de ventas por tipo de producto
 *     parameters:
 *       - in: query
 *         name: days
 *         schema: { type: integer, default: 30, minimum: 1, maximum: 365 }
 *     responses:
 *       200:
 *         description: Porcentaje de ventas por categoría (F/L/D/M)
 */
router.get(
  '/category-distribution',
  asyncHandler(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const data = await getCategoryDistribution({ days });
    res.json({ data });
  }),
);

/**
 * @swagger
 * /api/dashboard/top-products:
 *   get:
 *     tags: [Dashboard]
 *     summary: Productos más vendidos
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, minimum: 1, maximum: 50 }
 *       - in: query
 *         name: days
 *         schema: { type: integer, default: 30, minimum: 1, maximum: 365 }
 *     responses:
 *       200:
 *         description: Lista de productos ordenados por unidades vendidas
 */
router.get(
  '/top-products',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const data = await getTopProducts({ limit, days });
    res.json({ data });
  }),
);

/**
 * @swagger
 * /api/dashboard/critical-debts:
 *   get:
 *     tags: [Dashboard]
 *     summary: Clientes con adeudos más críticos
 *     parameters:
 *       - in: query
 *         name: days
 *         schema: { type: integer, default: 30, minimum: 1, maximum: 365 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 5, minimum: 1, maximum: 50 }
 *     responses:
 *       200:
 *         description: Lista de clientes ordenados por saldo pendiente descendente
 */
router.get(
  '/critical-debts',
  asyncHandler(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 50);
    const data = await getCriticalDebts({ days, limit });
    res.json({ data });
  }),
);

module.exports = router;
