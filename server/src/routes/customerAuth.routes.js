const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags: [CustomerAuth]
 *     summary: Registrar un nuevo cliente
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, email, password]
 *             properties:
 *               nombre: { type: string, example: Juan Pérez }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               telefono: { type: string, example: "2281234567" }
 *               escuela: { type: string }
 *               escuela_cct: { type: string }
 *     responses:
 *       201:
 *         description: Cliente registrado correctamente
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
 *       400:
 *         description: Datos inválidos (nombre, correo o contraseña faltantes, o contraseña menor a 8 caracteres)
 *       409:
 *         description: El correo ya está registrado
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { nombre, telefono, email, escuela, escuela_cct: escuelaCct, password } = req.body;

    if (!nombre || !email || !password) {
      const err = new Error('Nombre, correo y contraseña son requeridos');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    if (password.length < 8) {
      const err = new Error('La contraseña debe tener al menos 8 caracteres');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    // Verificar si ya existe un cliente con este email cuyo usuario no tiene supabase_uid
    // (cliente creado por admin o registro incompleto — se puede reclamar la cuenta)
    let claimableCliente = null;
    const { data: clienteConEmail } = await supabaseAdmin
      .from('cliente')
      .select('id_cliente, nombre, telefono, id_usuario')
      .eq('email', email)
      .maybeSingle();

    if (clienteConEmail?.id_usuario) {
      const { data: linkedUsuario } = await supabaseAdmin
        .from('usuario')
        .select('supabase_uid')
        .eq('id_usuario', clienteConEmail.id_usuario)
        .single();
      if (linkedUsuario && !linkedUsuario.supabase_uid) {
        claimableCliente = clienteConEmail;
      }
    }

    // Pre-check: teléfono duplicado (solo si no estamos reclamando un cliente existente)
    if (!claimableCliente && telefono) {
      const { count } = await supabaseAdmin
        .from('cliente')
        .select('id_cliente', { count: 'exact', head: true })
        .eq('telefono', telefono);

      if (count > 0) {
        const err = new Error('Este teléfono ya está registrado');
        err.status = 409;
        err.code = 'PHONE_TAKEN';
        throw err;
      }
    }

    const {
      data: { user: authUser },
      error: authError,
    } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nombre },
    });

    if (authError) {
      const message =
        authError.message === 'A user with this email address has already been registered'
          ? 'Este correo ya esta registrado'
          : authError.message;

      const err = new Error(message);
      err.status = 409;
      err.code = 'EMAIL_TAKEN';
      throw err;
    }

    let cliente;

    if (claimableCliente) {
      // Reclamar cliente existente: solo actualizar supabase_uid en el usuario ya existente
      const { error: uidError } = await supabaseAdmin
        .from('usuario')
        .update({ supabase_uid: authUser.id })
        .eq('id_usuario', claimableCliente.id_usuario);

      if (uidError) {
        await supabaseAdmin.auth.admin.deleteUser(authUser.id);
        throw uidError;
      }

      cliente = {
        id_cliente: claimableCliente.id_cliente,
        nombre: claimableCliente.nombre,
        email,
      };
    } else {
      // Flujo normal: crear usuario + cliente nuevos
      const { data: usuario, error: userError } = await supabaseAdmin
        .from('usuario')
        .insert({ password: 'managed-by-supabase-auth', rol: 'C', supabase_uid: authUser.id })
        .select('id_usuario')
        .single();

      if (userError) {
        await supabaseAdmin.auth.admin.deleteUser(authUser.id);
        throw userError;
      }

      const { data: newCliente, error: clientError } = await supabaseAdmin
        .from('cliente')
        .insert({
          id_usuario: usuario.id_usuario,
          nombre,
          telefono: telefono || null,
          email,
          escuela: escuela || null,
          escuela_cct: escuelaCct || null,
          frecuente: false,
        })
        .select('id_cliente, nombre, email')
        .single();

      if (clientError) {
        await supabaseAdmin.from('usuario').delete().eq('id_usuario', usuario.id_usuario);
        await supabaseAdmin.auth.admin.deleteUser(authUser.id);

        if (clientError.code === '23505') {
          const msg = clientError.message || '';
          let code = 'DUPLICATE_FIELD';
          let message = 'Un valor ingresado ya está en uso';
          if (msg.includes('email')) {
            code = 'EMAIL_TAKEN';
            message = 'Este correo ya está registrado';
          } else if (msg.includes('telefono')) {
            code = 'PHONE_TAKEN';
            message = 'Este teléfono ya está registrado';
          }
          const err = new Error(message);
          err.status = 409;
          err.code = code;
          throw err;
        }

        throw clientError;
      }

      cliente = newCliente;
    }

    res.status(201).json({
      data: {
        id_cliente: cliente.id_cliente,
        nombre: cliente.nombre,
        email: cliente.email,
      },
    });
  }),
);

router.post(
  '/request-reset',
  asyncHandler(async (req, res) => {
    const { email, redirectTo } = req.body;
    if (!email) return res.json({ ok: true });

    const { data: cliente } = await supabaseAdmin
      .from('cliente')
      .select('nombre, usuario(supabase_uid)')
      .eq('email', email)
      .maybeSingle();

    if (cliente?.usuario?.supabase_uid) {
      await supabaseAdmin.auth.admin.updateUserById(cliente.usuario.supabase_uid, {
        user_metadata: { nombre: cliente.nombre },
      });
    }

    const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
      redirectTo: redirectTo || process.env.CLIENT_URL,
    });

    if (error) {
      const isRateLimit =
        error.message?.toLowerCase().includes('rate limit') ||
        error.message?.toLowerCase().includes('email rate') ||
        error.status === 429;
      const err = new Error(
        isRateLimit
          ? 'Límite de correos alcanzado. Espera unos minutos e intenta de nuevo.'
          : error.message,
      );
      err.status = error.status || 500;
      throw err;
    }

    return res.json({ ok: true });
  }),
);

router.post(
  '/check-email',
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) return res.json({ exists: false });
    const { count } = await supabaseAdmin
      .from('cliente')
      .select('id_cliente', { count: 'exact', head: true })
      .eq('email', email);
    return res.json({ exists: (count ?? 0) > 0 });
  }),
);

module.exports = router;
