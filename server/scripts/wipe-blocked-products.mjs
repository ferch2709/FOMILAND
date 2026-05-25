/**
 * Hard-delete de los productos ocultos que estaban bloqueados por tener
 * referencias en venta_producto. Borra también las ventas que los
 * referencian (con sus abonos y todas sus filas de venta_producto), bajo el
 * supuesto de que esas eran ventas de prueba.
 *
 * Orden de borrado (respeta FKs):
 *  1. Encontrar venta_ids que contienen al menos uno de los productos bloqueados
 *  2. Borrar abonos de esas ventas
 *  3. Borrar todas las venta_producto de esas ventas
 *  4. Borrar las ventas
 *  5. Borrar producto_imagen de los productos
 *  6. Borrar archivos de Storage
 *  7. Borrar foami/libro/didactico
 *  8. Borrar producto
 *
 * ⚠ DESTRUCTIVO: ejecutar con consciencia.
 *
 * Uso: node server/scripts/wipe-blocked-products.mjs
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

async function findVentaIdsForProducts(productIds) {
  if (productIds.length === 0) return [];
  const { data, error } = await supabase
    .from('venta_producto')
    .select('id_venta')
    .in('id_producto', productIds);
  if (error) throw error;
  return [...new Set((data || []).map((r) => r.id_venta))];
}

async function getGalleryPaths(idProducto) {
  const { data, error } = await supabase
    .from('producto_imagen')
    .select('storage_path')
    .eq('id_producto', idProducto);
  if (error) throw error;
  return (data || []).map((r) => r.storage_path).filter(Boolean);
}

async function run() {
  console.log('▸ Listando productos ocultos…');
  const hidden = await listHidden();
  console.log(`  ${hidden.length} productos con oculto=true`);
  if (hidden.length === 0) {
    console.log('Nada que borrar.');
    return;
  }

  const productIds = hidden.map((p) => p.id_producto);

  console.log('');
  console.log('▸ Buscando ventas que referencian estos productos…');
  const ventaIds = await findVentaIdsForProducts(productIds);
  console.log(`  ${ventaIds.length} ventas afectadas: [${ventaIds.join(', ')}]`);

  if (ventaIds.length > 0) {
    console.log('');
    console.log(`▸ Borrando abonos de ${ventaIds.length} ventas…`);
    const { error: abonosErr, count: abonosCount } = await supabase
      .from('abonos')
      .delete({ count: 'exact' })
      .in('id_venta', ventaIds);
    if (abonosErr) throw new Error(`abonos: ${abonosErr.message}`);
    console.log(`  ${abonosCount ?? 0} abonos borrados`);

    console.log('');
    console.log(`▸ Borrando venta_producto de ${ventaIds.length} ventas…`);
    const { error: vpErr, count: vpCount } = await supabase
      .from('venta_producto')
      .delete({ count: 'exact' })
      .in('id_venta', ventaIds);
    if (vpErr) throw new Error(`venta_producto: ${vpErr.message}`);
    console.log(`  ${vpCount ?? 0} filas de venta_producto borradas`);

    console.log('');
    console.log(`▸ Borrando ${ventaIds.length} ventas…`);
    const { error: vErr, count: vCount } = await supabase
      .from('venta')
      .delete({ count: 'exact' })
      .in('id_venta', ventaIds);
    if (vErr) throw new Error(`venta: ${vErr.message}`);
    console.log(`  ${vCount ?? 0} ventas borradas`);
  }

  console.log('');
  console.log(`▸ Borrando ${hidden.length} productos…`);
  let success = 0;
  let failed = 0;
  for (const p of hidden) {
    try {
      // Storage
      const galleryPaths = await getGalleryPaths(p.id_producto);
      const allStoragePaths = [...new Set([...galleryPaths, p.imagen].filter(Boolean))];
      if (allStoragePaths.length > 0) {
        const { error: storageErr } = await supabase.storage.from(BUCKET).remove(allStoragePaths);
        if (storageErr) console.warn(`    ⚠ storage: ${storageErr.message}`);
      }

      // producto_imagen
      const { error: imgErr } = await supabase
        .from('producto_imagen')
        .delete()
        .eq('id_producto', p.id_producto);
      if (imgErr) throw new Error(`producto_imagen: ${imgErr.message}`);

      // Subtabla
      const subtable = SUBTABLE_BY_TIPO[p.tipo];
      if (subtable) {
        const { error: subErr } = await supabase
          .from(subtable)
          .delete()
          .eq('id_producto', p.id_producto);
        if (subErr) throw new Error(`${subtable}: ${subErr.message}`);
      }

      // producto
      const { error: prodErr } = await supabase
        .from('producto')
        .delete()
        .eq('id_producto', p.id_producto);
      if (prodErr) throw new Error(`producto: ${prodErr.message}`);

      console.log(`  ✓ #${p.id_producto} ${p.nombre_producto}`);
      success += 1;
    } catch (err) {
      console.error(`  ✗ #${p.id_producto} ${p.nombre_producto} → ${err.message}`);
      failed += 1;
    }
  }

  console.log('');
  console.log(`Resumen:`);
  console.log(`  productos borrados: ${success}`);
  console.log(`  productos fallidos: ${failed}`);
  console.log(`  ventas borradas:    ${ventaIds.length}`);
}

run().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
