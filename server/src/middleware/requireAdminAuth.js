const { supabaseAdmin } = require('../config/supabase');
const resolveAuthenticatedActor = require('./resolveAuthenticatedActor');

async function attachAdmin(req, _res, next) {
  try {
    const { user } = req.auth || {};

    const { data: adminUser, error: dbError } = await supabaseAdmin
      .from('usuario')
      .select('id_usuario, rol')
      .eq('supabase_uid', user.id)
      .single();

    if (dbError || !adminUser) {
      const err = new Error('Usuario administrador no encontrado en el sistema');
      err.status = 401;
      err.code = 'UNAUTHORIZED';
      return next(err);
    }

    if (adminUser.rol !== 'A') {
      const err = new Error('Acceso restringido a administradores');
      err.status = 403;
      err.code = 'FORBIDDEN';
      return next(err);
    }

    req.admin = {
      id_usuario: adminUser.id_usuario,
      correo: user.email,
      nombre: user.user_metadata?.nombre ?? null,
      rol: adminUser.rol,
      supabase_uid: user.id,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = [resolveAuthenticatedActor, attachAdmin];
