/**
 * Hard-delete de productos previamente soft-deleted (oculto=true).
 *
 * Safety:
 * - Para cada producto oculto, cuenta referencias en `venta_producto`. Si
 *   tiene ventas asociadas, NO lo borra y lo reporta. Borrar rompería el
 *   historial de ventas (FK).
 * - Para los que sí están "limpios", borra en orden: producto_imagen →
 *   archivos en Storage → subtabla (foami/libro/didactico) → producto.
 *
 * Uso:
 *   node server/scripts/delete-hidden-products.mjs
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

const BUCKET = 'productos';
const SUBTABLE_BY_TIPO = { F: 'foami', L: 'libro', D: 'didactico' };

async function listHidden() {
  const { data, error } = await supabase
    .from('producto')
    .select('id_producto, nombre_producto, tipo, imagen')
    .eq('oculto', true)
    .order('id_producto', { ascending: true });
  if (error) throw error;
  return data || [];
}

async function countVentaRefs(idProducto) {
  const { count, error } = await supabase
    .from('venta_producto')
    .select('id_venta', { count: 'exact', head: true })
    .eq('id_producto', idProducto);
  if (error) throw error;
  return count || 0;
}

async function getGalleryPaths(idProducto) {
  const { data, error } = await supabase
    .from('producto_imagen')
    .select('storage_path')
    .eq('id_producto', idProducto);
  if (error) throw error;
  return (data || []).map((r) => r.storage_path).filter(Boolean);
}

async function deleteProduct(producto) {
  const { id_producto: id, tipo, imagen } = producto;

  // 1. Storage: borrar imágenes (gallery + cover legacy)
  const galleryPaths = await getGalleryPaths(id);
  const allStoragePaths = [...new Set([...galleryPaths, imagen].filter(Boolean))];
  if (allStoragePaths.length > 0) {
    const { error: storageErr } = await supabase.storage.from(BUCKET).remove(allStoragePaths);
    if (storageErr) {
      // No abortar por storage — el archivo puede ya no existir.
      console.warn(`    ⚠ storage: ${storageErr.message}`);
    }
  }

  // 2. producto_imagen rows
  const { error: imgErr } = await supabase.from('producto_imagen').delete().eq('id_producto', id);
  if (imgErr) throw new Error(`producto_imagen: ${imgErr.message}`);

  // 3. Subtabla (foami/libro/didactico)
  const subtable = SUBTABLE_BY_TIPO[tipo];
  if (subtable) {
    const { error: subErr } = await supabase.from(subtable).delete().eq('id_producto', id);
    if (subErr) throw new Error(`${subtable}: ${subErr.message}`);
  }

  // 4. producto
  const { error: prodErr } = await supabase.from('producto').delete().eq('id_producto', id);
  if (prodErr) throw new Error(`producto: ${prodErr.message}`);
}

async function run() {
  console.log('▸ Listando productos ocultos…');
  const hidden = await listHidden();
  console.log(`  ${hidden.length} productos con oculto=true encontrados`);
  console.log('');

  if (hidden.length === 0) {
    console.log('Nada que borrar. Listo.');
    return;
  }

  const safe = [];
  const blocked = [];

  console.log('▸ Verificando dependencias en venta_producto…');
  for (const p of hidden) {
    const refs = await countVentaRefs(p.id_producto);
    if (refs > 0) {
      blocked.push({ ...p, refs });
      console.log(
        `  🔒 #${p.id_producto} ${p.nombre_producto} → ${refs} venta(s) asociada(s) — NO se borra`,
      );
    } else {
      safe.push(p);
      console.log(`  ✓ #${p.id_producto} ${p.nombre_producto} → sin ventas, borrable`);
    }
  }

  console.log('');
  console.log(`▸ Borrando ${safe.length} productos sin ventas…`);
  let success = 0;
  let failed = 0;
  for (const p of safe) {
    try {
      await deleteProduct(p);
      console.log(`  ✓ #${p.id_producto} ${p.nombre_producto}`);
      success += 1;
    } catch (err) {
      console.error(`  ✗ #${p.id_producto} ${p.nombre_producto} → ${err.message}`);
      failed += 1;
    }
  }

  console.log('');
  console.log(`Resumen:`);
  console.log(`  borrados:  ${success}`);
  console.log(`  fallidos:  ${failed}`);
  console.log(`  bloqueados (con ventas): ${blocked.length}`);
  if (blocked.length > 0) {
    console.log('');
    console.log('Los siguientes NO se borraron porque tienen ventas asociadas:');
    for (const b of blocked) {
      console.log(
        `  - #${b.id_producto} ${b.nombre_producto} (${b.refs} venta${b.refs === 1 ? '' : 's'})`,
      );
    }
    console.log('');
    console.log('Si quieres borrarlos también, primero hay que borrar las ventas');
    console.log('asociadas. Avísame antes de hacerlo (eso rompe el historial fiscal).');
  }
}

run().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
