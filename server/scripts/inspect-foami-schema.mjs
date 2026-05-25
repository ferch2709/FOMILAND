/**
 * Inspección read-only del schema de la tabla `foami`.
 * No modifica nada. Solo lee 1 row existente (de cualquier producto, incluso
 * oculto) para imprimir las columnas + un dry-run de inserción con `personaje:
 * null` para detectar si la columna es nullable.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function inspect() {
  console.log('▸ Leyendo 1 row de foami para ver columnas existentes…');
  const { data, error } = await supabase.from('foami').select('*').limit(1);
  if (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
  if (!data || data.length === 0) {
    console.log('  (sin rows en la tabla foami)');
  } else {
    console.log('  columnas:', Object.keys(data[0]).join(', '));
    console.log('  ejemplo de row:', JSON.stringify(data[0], null, 2));
  }

  console.log('');
  console.log('▸ Revisando si hay rows existentes con personaje=null…');
  const { data: nullRows, error: nullErr } = await supabase
    .from('foami')
    .select('id_producto, coloreado, tamano, personaje')
    .is('personaje', null)
    .limit(5);
  if (nullErr) {
    console.error('Error:', nullErr.message);
  } else {
    console.log(`  ${nullRows?.length ?? 0} rows con personaje=null encontradas`);
    if (nullRows?.length > 0) {
      console.log('  → la columna personaje SÍ acepta null');
    } else {
      console.log('  → no hay evidencia (ningún row tiene null), pero puede aceptar');
    }
  }

  console.log('');
  console.log('▸ Revisando rows con temporada=null…');
  const { data: tempNullRows, error: tempErr } = await supabase
    .from('foami')
    .select('id_producto, temporada')
    .is('temporada', null)
    .limit(5);
  if (tempErr) {
    console.error('Error:', tempErr.message);
  } else {
    console.log(`  ${tempNullRows?.length ?? 0} rows con temporada=null encontradas`);
  }

  console.log('');
  console.log('▸ Lista de valores únicos de coloreado existentes:');
  const { data: coloreados } = await supabase.from('foami').select('coloreado');
  const uniqueColoreados = [...new Set((coloreados || []).map((r) => r.coloreado))];
  console.log('  ', uniqueColoreados);

  console.log('');
  console.log('▸ Lista de valores únicos de tamano existentes:');
  const { data: tamanos } = await supabase.from('foami').select('tamano');
  const uniqueTamanos = [...new Set((tamanos || []).map((r) => r.tamano))];
  console.log('  ', uniqueTamanos);

  console.log('');
  console.log('▸ Lista de valores únicos de personaje existentes:');
  const { data: personajes } = await supabase.from('foami').select('personaje');
  const uniquePersonajes = [...new Set((personajes || []).map((r) => r.personaje))];
  console.log('  ', uniquePersonajes);
}

inspect().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
