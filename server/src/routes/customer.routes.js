const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../middleware/asyncHandler');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();
const STORAGE_BUCKET = 'productos';

function getProductImageUrl(imagePath) {
  if (!imagePath) return null;
  const { data } = supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(imagePath);
  return data.publicUrl;
}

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
      .select('id_venta, fecha, tipo_pago, total, cliente(nombre, email, telefono, escuela)')
      .eq('id_cliente', idCliente)
      .order('fecha', { ascending: false });

    if (ventasError) throw ventasError;

    const ventasConDetalle = await Promise.all(
      (ventas || []).map(async (venta) => {
        const { data: productos, error: prodError } = await supabaseAdmin
          .from('venta_producto')
          .select('id_producto, cantidad, p_unitario_venta, producto(nombre_producto, tipo, imagen)')
          .eq('id_venta', venta.id_venta);

        if (prodError) throw prodError;

        const productosWithImageUrl = (productos || []).map((item) => ({
          ...item,
          imagen_url: getProductImageUrl(item.producto?.imagen),
          producto: item.producto
            ? { ...item.producto, imagen_url: getProductImageUrl(item.producto.imagen) }
            : item.producto,
        }));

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
          cliente: venta.cliente || {
            nombre: req.customer.nombre,
            email: req.customer.email,
            telefono: req.customer.telefono,
            escuela: req.customer.escuela,
          },
          productos: productosWithImageUrl,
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
          telefono: req.customer.telefono,
          escuela: req.customer.escuela,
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
        telefono: req.customer.telefono,
        escuela: req.customer.escuela,
      },
    });
  }),
);

const updateProfileSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(150),
  telefono: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
  escuela: z
    .string()
    .trim()
    .max(150)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
});

/**
 * @swagger
 * /api/me/profile:
 *   patch:
 *     tags: [CustomerAuth]
 *     summary: Actualizar perfil del cliente autenticado
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre]
 *             properties:
 *               nombre: { type: string }
 *               telefono: { type: string }
 *               escuela: { type: string }
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *       400:
 *         description: Error de validación o datos inválidos
 */
router.patch(
  '/profile',
  asyncHandler(async (req, res) => {
    const result = updateProfileSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos inválidos',
          details: result.error.flatten().fieldErrors,
        },
      });
      return;
    }

    const { nombre, telefono, escuela } = result.data;
    const { id_cliente: idCliente } = req.customer;

    const { data: updatedCliente, error: updateError } = await supabaseAdmin
      .from('cliente')
      .update({
        nombre,
        telefono,
        escuela,
      })
      .eq('id_cliente', idCliente)
      .select('id_cliente, nombre, email, telefono, escuela')
      .single();

    if (updateError) throw updateError;

    res.json({
      data: updatedCliente,
    });
  }),
);

module.exports = router;
