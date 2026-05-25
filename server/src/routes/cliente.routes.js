const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const {
  searchClientes,
  searchClientesConSaldo,
  createCliente,
  updateCliente,
  changeClientePassword,
} = require('../services/cliente.service');
const {
  createClienteSchema,
  updateClienteSchema,
  changeClientePasswordSchema,
} = require('../schemas/cliente.schema');

const router = express.Router();

/**
 * @swagger
 * /api/clientes:
 *   get:
 *     tags: [Clientes]
 *     summary: Buscar clientes con búsqueda y filtros
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Buscar por nombre o correo
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, minimum: 1, maximum: 100 }
 *       - in: query
 *         name: with_saldo
 *         schema: { type: boolean }
 *         description: Si es true incluye saldo pendiente por cliente
 *     responses:
 *       200:
 *         description: Lista de clientes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items: { type: object }
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : undefined;
    const withSaldo = req.query.with_saldo === 'true';

    const data = withSaldo
      ? await searchClientesConSaldo({ q: q || undefined, limit })
      : await searchClientes({ q: q || undefined, limit });

    res.json({ data });
  }),
);

/**
 * @swagger
 * /api/clientes:
 *   post:
 *     tags: [Clientes]
 *     summary: Crear un nuevo cliente (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, email]
 *             properties:
 *               nombre: { type: string }
 *               email: { type: string, format: email }
 *               telefono: { type: string }
 *               escuela: { type: string }
 *               escuela_cct: { type: string }
 *               frecuente: { type: boolean, default: false }
 *     responses:
 *       201:
 *         description: Cliente creado
 *       400:
 *         description: Error de validación
 *       409:
 *         description: El correo ya está registrado
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const result = createClienteSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos invalidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const cliente = await createCliente(result.data);
    return res.status(201).json({ data: cliente });
  }),
);

/**
 * @swagger
 * /api/clientes/{id}:
 *   patch:
 *     tags: [Clientes]
 *     summary: Actualizar datos de un cliente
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
 *             properties:
 *               nombre: { type: string }
 *               email: { type: string, format: email }
 *               telefono: { type: string }
 *               escuela: { type: string }
 *               escuela_cct: { type: string }
 *               frecuente: { type: boolean }
 *     responses:
 *       200:
 *         description: Cliente actualizado
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Cliente no encontrado
 */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      const err = new Error('ID invalido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = updateClienteSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos invalidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const cliente = await updateCliente(id, result.data);
    return res.json({ data: cliente });
  }),
);

/**
 * @swagger
 * /api/clientes/{id}/password:
 *   post:
 *     tags: [Clientes]
 *     summary: Cambiar contraseña de un cliente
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
 *             required: [password]
 *             properties:
 *               password: { type: string, minLength: 8 }
 *     responses:
 *       200:
 *         description: Contraseña actualizada
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Cliente no encontrado
 */
router.post(
  '/:id/password',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      const err = new Error('ID invalido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = changeClientePasswordSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos invalidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    await changeClientePassword(id, result.data.password);
    return res.json({ data: { ok: true } });
  }),
);

module.exports = router;
