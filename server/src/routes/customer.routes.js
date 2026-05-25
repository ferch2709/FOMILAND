const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();

/**
 * @swagger
 * /api/me/orders:
 *   get:
 *     tags: [CustomerAuth]
 *     summary: Historial de compras del cliente autenticado
 *     description: Retorna todas las ventas del cliente con productos, abonos y saldo pendiente por orden.
 *     responses:
 *       200:
 *         description: Historial de compras
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     cliente:
 *                       type: object
 *                       properties:
 *                         id_cliente: { type: integer }
 *                         nombre: { type: string }
 *                         email: { type: string }
 *                         saldo_pendiente_total: { type: number }
 *                     ventas:
 *                       type: array
 *       401:
 *         description: Token inválido o usuario no es cliente
 */
router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const { id_cliente: idCliente } = req.customer;

    const { data: ventas, error: ventasError } = await supabaseAdmin
      .from('venta')
      .select('id_venta, fecha, tipo_pago, total')
      .eq('id_cliente', idCliente)
      .order('fecha', { ascending: false });

    if (ventasError) throw ventasError;

    const ventasConDetalle = await Promise.all(
      (ventas || []).map(async (venta) => {
        const { data: productos, error: prodError } = await supabaseAdmin
          .from('venta_producto')
          .select('id_producto, cantidad, p_unitario_venta, producto(nombre_producto, tipo)')
          .eq('id_venta', venta.id_venta);

        if (prodError) throw prodError;

        let abonos = [];
        let saldoPendiente = 0;

        if (venta.tipo_pago === 'A') {
          const { data: abonosData, error: abonosError } = await supabaseAdmin
            .from('abonos')
            .select('id_abono, monto_abonado, fecha')
            .eq('id_venta', venta.id_venta)
            .order('fecha', { ascending: true });

          if (abonosError) throw abonosError;

          abonos = abonosData || [];
          const totalAbonado = abonos.reduce((sum, a) => sum + Number(a.monto_abonado), 0);
          saldoPendiente = Math.max(0, Number(venta.total) - totalAbonado);
        }

        return {
          ...venta,
          productos: productos || [],
          abonos,
          saldo_pendiente: saldoPendiente,
        };
      }),
    );

    const saldoPendienteTotal = ventasConDetalle.reduce(
      (sum, v) => sum + Number(v.saldo_pendiente),
      0,
    );

    res.json({
      data: {
        cliente: {
          id_cliente: req.customer.id_cliente,
          nombre: req.customer.nombre,
          email: req.customer.email,
          saldo_pendiente_total: saldoPendienteTotal,
        },
        ventas: ventasConDetalle,
      },
    });
  }),
);

/**
 * @swagger
 * /api/me/profile:
 *   get:
 *     tags: [CustomerAuth]
 *     summary: Perfil del cliente autenticado
 *     responses:
 *       200:
 *         description: Datos del perfil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     id_cliente: { type: integer }
 *                     nombre: { type: string }
 *                     email: { type: string }
 *       401:
 *         description: No autenticado
 */
router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    res.json({
      data: {
        id_cliente: req.customer.id_cliente,
        nombre: req.customer.nombre,
        email: req.customer.email,
      },
    });
  }),
);

module.exports = router;
