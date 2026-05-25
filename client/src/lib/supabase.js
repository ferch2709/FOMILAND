import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan variables del frontend: define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el .env. La SUPABASE_SERVICE_ROLE_KEY NO debe usar el prefijo VITE_ — solo el backend la lee con process.env.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
