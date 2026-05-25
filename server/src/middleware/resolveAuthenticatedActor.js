const { supabaseAdmin } = require('../config/supabase');

async function resolveAuthenticatedActor(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Token de autenticacion requerido');
    err.status = 401;
    err.code = 'UNAUTHORIZED';
    return next(err);
  }

  const token = authHeader.split(' ')[1];

  try {
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      const err = new Error('Token invalido o expirado');
      err.status = 401;
      err.code = 'UNAUTHORIZED';
      return next(err);
    }

    req.auth = {
      token,
      user,
    };

    return next();
  } catch (error) {
    const err = new Error('Error de autenticacion');
    err.status = 401;
    err.code = 'UNAUTHORIZED';
    err.cause = error;
    return next(err);
  }
}

module.exports = resolveAuthenticatedActor;
