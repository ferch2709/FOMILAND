// Este archivo configura el cliente de Supabase para la aplicación. Exporta dos cosas:

const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

// 1. `supabaseAdmin`: Un cliente de Supabase que utiliza la clave de rol de servicio para operaciones administrativas. Este cliente tiene acceso completo a la base de datos y se usa para tareas como la gestión de usuarios o la ejecución de consultas que requieren privilegios elevados.

const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey);

// 2. `createUserClient`: Una función que crea un cliente de Supabase para un usuario autenticado, utilizando el token JWT.

const createUserClient = (token) =>
  createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

// Al exportar ambos, el servidor puede usar `supabaseAdmin` para tareas administrativas y `createUserClient` para crear clientes específicos de usuario cuando sea necesario.

module.exports = {
  supabaseAdmin,
  createUserClient,
};
