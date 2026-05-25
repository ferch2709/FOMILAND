const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { createVentaSchema, createAbonoSchema } = require('../schemas/venta.schema');
const {
  getVentas,
  getVentaById,
  createVenta,
  createAbono,
  deleteVenta,
  updateVenta,
} = require('../services/venta.service');

const router = express.Router();

/**
 * @swagger
 * /api/ventas:
 *   get:
 *     tags: [Ventas]
 *     summary: Listar ventas con paginación
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Buscar por nombre de cliente
 *       - in: query
 *         name: tipo_pago
 *         schema: { type: string, enum: [C, A] }
 *         description: C = Contado, A = Crédito
 *     responses:
 *       200:
 *         description: Lista paginada de ventas
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : undefined;
    const { tipo_pago: tipoPago } = req.query;
    const parsedClienteId = parseInt(req.query.id_cliente, 10);
    const idClienteFilter = Number.isNaN(parsedClienteId) ? undefined : parsedClienteId;

    const validTypes = ['C', 'A'];
    const tipoPagoFilter =
      typeof tipoPago === 'string' && validTypes.includes(tipoPago) ? tipoPago : undefined;

    const { ventas, total } = await getVentas({
      limit,
      offset,
      search: search || undefined,
      tipoPago: tipoPagoFilter,
      idCliente: idClienteFilter,
    });

    res.json({
      data: ventas,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  }),
);

/**
 * @swagger
 * /api/ventas/{id}:
 *   get:
 *     tags: [Ventas]
 *     summary: Obtener detalle de una venta
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Detalle de la venta con productos y abonos
 *       404:
 *         description: Venta no encontrada
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID inválido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const venta = await getVentaById(id);
    res.json({ data: venta });
  }),
);

/**
 * @swagger
 * /api/ventas:
 *   post:
 *     tags: [Ventas]
 *     summary: Registrar una nueva venta
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [id_cliente, tipo_pago, productos]
 *             properties:
 *               id_cliente:
 *                 type: integer
 *               tipo_pago:
 *                 type: string
 *                 enum: [C, A]
 *               productos:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     id_producto: { type: integer }
 *                     cantidad: { type: integer }
 *               monto_abono_inicial:
 *                 type: number
 *                 description: Requerido si tipo_pago = A. Mínimo 50% del total.
 *     responses:
 *       201:
 *         description: Venta creada
 *       400:
 *         description: Error de validación
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const result = createVentaSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos invalidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const venta = await createVenta(result.data);
    return res.status(201).json({ data: venta });
  }),
);

/**
 * @swagger
 * /api/ventas/{id}/abonos:
 *   post:
 *     tags: [Ventas]
 *     summary: Registrar un abono a una venta a crédito
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [monto]
 *             properties:
 *               monto:
 *                 type: number
 *                 description: Monto del abono. No puede exceder el saldo pendiente.
 *     responses:
 *       201:
 *         description: Abono registrado y venta actualizada
 *       400:
 *         description: Monto inválido o excede el saldo pendiente
 *       404:
 *         description: Venta no encontrada
 */
router.post(
  '/:id/abonos',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID invalido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = createAbonoSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos invalidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const venta = await createAbono(id, result.data);
    return res.status(201).json({ data: venta });
  }),
);

/**
 * @swagger
 * /api/ventas/{id}:
 *   put:
 *     tags: [Ventas]
 *     summary: Actualizar una venta existente
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [id_cliente, tipo_pago, productos]
 *             properties:
 *               id_cliente: { type: integer }
 *               tipo_pago: { type: string, enum: [C, A] }
 *               productos:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     id_producto: { type: integer }
 *                     cantidad: { type: integer }
 *               monto_abono_inicial: { type: number }
 *     responses:
 *       200:
 *         description: Venta actualizada
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Venta no encontrada
 */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID invalido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = createVentaSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos invalidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const venta = await updateVenta(id, result.data);
    return res.json({ data: venta });
  }),
);

/**
 * @swagger
 * /api/ventas/{id}:
 *   delete:
 *     tags: [Ventas]
 *     summary: Eliminar una venta
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Venta eliminada
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Venta no encontrada
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID invalido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = await deleteVenta(id);
    return res.json({ data: result });
  }),
);

module.exports = router;
