const { supabaseAdmin } = require('../config/supabase');

async function searchClientes({ q, limit = 20 } = {}) {
  let query = supabaseAdmin
    .from('cliente')
    .select('id_cliente, nombre, telefono, email, escuela, frecuente, id_usuario');

  if (q) {
    query = query.or(`nombre.ilike.%${q}%,telefono.ilike.%${q}%,email.ilike.%${q}%`);
  }

  query = query.order('nombre', { ascending: true }).limit(limit);

  const { data, error } = await query;

  if (error) throw error;

  return data;
}

async function getClienteById(id) {
  const { data, error } = await supabaseAdmin
    .from('cliente')
    .select('*')
    .eq('id_cliente', id)
    .single();

  if (error) {
    // PGRST116 = "no rows returned" — único caso que es realmente "no encontrado"
    if (error.code === 'PGRST116') {
      const err = new Error('Cliente no encontrado');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }
    // Cualquier otro error de Supabase (permiso, red, etc.) lo relanzamos tal cual
    throw error;
  }

  if (!data) {
    const err = new Error('Cliente no encontrado');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  return data;
}

// Suma el saldo pendiente agregado de cada cliente (ventas a credito - abonos).
// Devuelve Map<id_cliente, saldoPendiente>. Solo cuenta saldos > 0.
async function getSaldosPendientesByCliente(clienteIds) {
  if (!clienteIds || clienteIds.length === 0) return new Map();

  const { data: ventas, error: ventasError } = await supabaseAdmin
    .from('venta')
    .select('id_venta, id_cliente, total')
    .eq('tipo_pago', 'A')
    .in('id_cliente', clienteIds);

  if (ventasError) throw ventasError;
  if (!ventas || ventas.length === 0) return new Map();

  const ventaIds = ventas.map((v) => v.id_venta);
  const { data: abonos, error: abonosError } = await supabaseAdmin
    .from('abonos')
    .select('id_venta, monto_abonado')
    .in('id_venta', ventaIds);

  if (abonosError) throw abonosError;

  const abonosPorVenta = new Map();
  for (const abono of abonos || []) {
    abonosPorVenta.set(
      abono.id_venta,
      (abonosPorVenta.get(abono.id_venta) || 0) + Number(abono.monto_abonado),
    );
  }

  const saldosPorCliente = new Map();
  for (const venta of ventas) {
    const abonado = abonosPorVenta.get(venta.id_venta) || 0;
    const saldo = Number(venta.total) - abonado;
    if (saldo <= 0) continue;
    saldosPorCliente.set(venta.id_cliente, (saldosPorCliente.get(venta.id_cliente) || 0) + saldo);
  }

  return saldosPorCliente;
}

async function searchClientesConSaldo({ q, limit = 20 } = {}) {
  const clientes = await searchClientes({ q, limit });
  if (clientes.length === 0) return clientes;

  const saldos = await getSaldosPendientesByCliente(clientes.map((c) => c.id_cliente));

  return clientes.map((cliente) => ({
    ...cliente,
    saldo_pendiente: saldos.get(cliente.id_cliente) || 0,
  }));
}

async function createCliente({ nombre, telefono, email, escuela, escuela_cct: escuelaCct }) {
  const payload = {
    nombre: nombre.trim(),
    telefono: telefono?.trim() || null,
    email: email?.trim() || null,
    escuela: escuela?.trim() || null,
    escuela_cct: escuelaCct?.trim() || null,
  };

  const { data, error } = await supabaseAdmin
    .from('cliente')
    .insert(payload)
    .select('id_cliente, nombre, telefono, email, escuela, frecuente')
    .single();

  if (error) {
    if (error.code === '23505') {
      const err = new Error('Ya existe un cliente con ese correo');
      err.status = 409;
      err.code = 'CONFLICT';
      throw err;
    }
    throw error;
  }

  return data;
}

async function updateCliente(id, { nombre, telefono, email, escuela, frecuente }) {
  const cliente = await getClienteById(id);

  const payload = {};
  if (nombre !== undefined) payload.nombre = nombre.trim();
  if (telefono !== undefined) payload.telefono = telefono?.trim() || null;
  if (email !== undefined) payload.email = email?.trim() || null;
  if (escuela !== undefined) payload.escuela = escuela?.trim() || null;
  if (frecuente !== undefined) payload.frecuente = Boolean(frecuente);

  const { data, error } = await supabaseAdmin
    .from('cliente')
    .update(payload)
    .eq('id_cliente', id)
    .select('id_cliente, nombre, telefono, email, escuela, frecuente')
    .single();

  if (error) {
    if (error.code === '23505') {
      const err = new Error('Ya existe un cliente con ese correo');
      err.status = 409;
      err.code = 'CONFLICT';
      throw err;
    }
    throw error;
  }

  // Si cambió el email y el cliente tiene cuenta en Auth, sincronizar
  if (email !== undefined && email !== cliente.email && cliente.id_usuario) {
    const { data: usuario } = await supabaseAdmin
      .from('usuario')
      .select('supabase_uid')
      .eq('id_usuario', cliente.id_usuario)
      .single();

    if (usuario?.supabase_uid) {
      await supabaseAdmin.auth.admin.updateUserById(usuario.supabase_uid, {
        email: email.trim(),
      });
    }
  }

  return data;
}

async function _createAuthAccount(cliente, password) {
  if (!cliente.email) {
    const err = new Error(
      'Este cliente no tiene correo registrado. Agrega un correo antes de crear su cuenta de acceso.',
    );
    err.status = 400;
    err.code = 'NO_EMAIL';
    throw err;
  }

  const {
    data: { user: authUser },
    error: authError,
  } = await supabaseAdmin.auth.admin.createUser({
    email: cliente.email,
    password,
    email_confirm: true,
  });

  if (authError) {
    const message = authError.message.includes('already been registered')
      ? 'Este correo ya está registrado en el sistema de autenticación'
      : authError.message;
    const err = new Error(message);
    err.status = 409;
    err.code = 'EMAIL_TAKEN';
    throw err;
  }

  const { data: usuario, error: userError } = await supabaseAdmin
    .from('usuario')
    .insert({ password: 'managed-by-supabase-auth', rol: 'C', supabase_uid: authUser.id })
    .select('id_usuario')
    .single();

  if (userError) {
    await supabaseAdmin.auth.admin.deleteUser(authUser.id);
    throw userError;
  }

  const { error: linkError } = await supabaseAdmin
    .from('cliente')
    .update({ id_usuario: usuario.id_usuario })
    .eq('id_cliente', cliente.id_cliente);

  if (linkError) {
    await supabaseAdmin.from('usuario').delete().eq('id_usuario', usuario.id_usuario);
    await supabaseAdmin.auth.admin.deleteUser(authUser.id);
    throw linkError;
  }
}

async function changeClientePassword(id, password) {
  const cliente = await getClienteById(id);

  // Cliente sin cuenta auth: crearla con la contraseña proporcionada
  if (!cliente.id_usuario) {
    await _createAuthAccount(cliente, password);
    return;
  }

  const { data: usuario, error: usuarioError } = await supabaseAdmin
    .from('usuario')
    .select('supabase_uid')
    .eq('id_usuario', cliente.id_usuario)
    .single();

  if (usuarioError) throw usuarioError;

  // Tiene id_usuario pero sin supabase_uid: también crear cuenta auth
  if (!usuario?.supabase_uid) {
    await _createAuthAccount(cliente, password);
    return;
  }

  // Cuenta existente: solo actualizar contraseña
  const { error } = await supabaseAdmin.auth.admin.updateUserById(usuario.supabase_uid, {
    password,
  });

  if (error) throw error;
}

module.exports = {
  searchClientes,
  searchClientesConSaldo,
  getClienteById,
  createCliente,
  updateCliente,
  changeClientePassword,
};
