const { supabaseAdmin } = require('../config/supabase');
const resolveAuthenticatedActor = require('./resolveAuthenticatedActor');

async function attachCustomer(req, _res, next) {
  try {
    const { user } = req.auth || {};

    if (!user) {
      const err = new Error('Token de autenticacion requerido');
      err.status = 401;
      err.code = 'UNAUTHORIZED';
      return next(err);
    }

    const { data: dbUser, error: userError } = await supabaseAdmin
      .from('usuario')
      .select('id_usuario, rol')
      .eq('supabase_uid', user.id)
      .single();

    if (userError || !dbUser) {
      const err = new Error('Usuario no encontrado en el sistema');
      err.status = 401;
      err.code = 'UNAUTHORIZED';
      return next(err);
    }

    if (dbUser.rol !== 'C') {
      const err = new Error('Acceso restringido a clientes');
      err.status = 403;
      err.code = 'FORBIDDEN';
      return next(err);
    }

    const { data: cliente, error: clientError } = await supabaseAdmin
      .from('cliente')
      .select('id_cliente, nombre, email, telefono, escuela')
      .eq('id_usuario', dbUser.id_usuario)
      .single();

    if (clientError || !cliente) {
      const err = new Error('Perfil de cliente no encontrado');
      err.status = 404;
      err.code = 'NOT_FOUND';
      return next(err);
    }

    req.customer = {
      id_cliente: cliente.id_cliente,
      id_usuario: dbUser.id_usuario,
      nombre: cliente.nombre,
      email: cliente.email,
      telefono: cliente.telefono,
      escuela: cliente.escuela,
      supabase_uid: user.id,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = [resolveAuthenticatedActor, attachCustomer];
