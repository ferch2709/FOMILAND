/**
 * Seed de productos reales de Fomi de Veracruz — línea dulceros.
 *
 * Comportamiento:
 * 1. Soft-delete (oculto=true) de TODOS los productos visibles existentes.
 *    No borra registros para preservar referencias en venta_producto.
 * 2. Sube cada imagen a Supabase Storage (bucket "productos") en
 *    `dulceros/{slug}.jpeg`.
 * 3. Crea el producto vía RPC `create_product_with_subtable` con la fila
 *    en la subtabla `foami` (Impreso, Dulcero, personaje).
 * 4. Asocia la imagen al producto vía `producto_imagen` (orden 0) y
 *    actualiza `producto.imagen` para el cover legacy.
 *
 * Uso:
 *   node server/scripts/seed-productos-dulceros.mjs
 *
 * Requiere las env vars del backend (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 * cargadas. El script usa dotenv apuntando al .env raíz del repo.
 */

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const IMAGES_DIR = '/Users/emilio/Downloads/Productos Dulceros';
const BUCKET = 'productos';
const PRECIO = 6;
const STORAGE_PREFIX = 'dulceros';

/**
 * Cada entrada vincula el nombre que verá el cliente, el archivo de imagen
 * en disco, el stock disponible y la descripción narrativa. La descripción
 * sigue la misma estructura para que la lista del catálogo lea uniforme.
 */
// La columna `foami.personaje` acepta strings libres (verificado con script
// de inspección read-only: ya hay rows con "Bluey", "Caballo", etc.). Las
// categorías del frontend (Superhéroes, Princesas, etc.) son sugerencias,
// no un enum estricto. Aquí guardamos el nombre real del personaje.
const PRODUCTOS = [
  {
    nombre: 'Woody',
    archivo: 'Woody.jpeg',
    stock: 8,
    personaje: 'Woody',
    descripcion: 'Foami impreso de Woody, el sheriff vaquero. Tamaño dulcero.',
  },
  {
    nombre: 'Lilo',
    archivo: 'Lilo.jpeg',
    stock: 2,
    personaje: 'Lilo',
    descripcion: 'Foami impreso de Lilo, la pequeña hawaiana. Tamaño dulcero.',
  },
  {
    nombre: 'Sirenita',
    archivo: 'Sirenita.jpeg',
    stock: 2,
    personaje: 'Sirenita',
    descripcion: 'Foami impreso de la Sirenita, la princesa del mar. Tamaño dulcero.',
  },
  {
    nombre: 'Isabella Madrigal',
    archivo: 'Isabela Madrigal.jpeg',
    stock: 2,
    personaje: 'Isabella Madrigal',
    descripcion: 'Foami impreso de Isabella Madrigal, la hermana mayor de Encanto. Tamaño dulcero.',
  },
  {
    nombre: 'Isabella Madrigal chibi',
    archivo: 'Isabella Madrigal chibi.jpeg',
    stock: 1,
    personaje: 'Isabella Madrigal',
    descripcion: 'Foami impreso de Isabella Madrigal en versión chibi de Encanto. Tamaño dulcero.',
  },
  {
    nombre: 'Bruno Madrigal',
    archivo: 'Bruno Madrigal.jpeg',
    stock: 1,
    personaje: 'Bruno Madrigal',
    descripcion: 'Foami impreso de Bruno Madrigal, el tío visionario de Encanto. Tamaño dulcero.',
  },
  {
    nombre: 'Ana',
    archivo: 'Ana.jpeg',
    stock: 5,
    personaje: 'Ana',
    descripcion: 'Foami impreso de Ana, la princesa de Arendelle. Tamaño dulcero.',
  },
  {
    nombre: 'Kristoff',
    archivo: 'Kristoff.jpeg',
    stock: 5,
    personaje: 'Kristoff',
    descripcion: 'Foami impreso de Kristoff, el recolector de hielo de Arendelle. Tamaño dulcero.',
  },
  {
    nombre: 'Bam-Bam',
    archivo: 'Bam-Bam.jpeg',
    stock: 1,
    personaje: 'Bam-Bam',
    descripcion: 'Foami impreso de Bam-Bam, el bebé fuerte de Los Picapiedra. Tamaño dulcero.',
  },
  {
    nombre: 'Peach',
    archivo: 'Peach.jpeg',
    stock: 5,
    personaje: 'Princesa Peach',
    descripcion: 'Foami impreso de la princesa Peach, del Reino Champiñón. Tamaño dulcero.',
  },
  {
    nombre: 'Sonic A',
    archivo: 'Sonic A.jpeg',
    stock: 2,
    personaje: 'Sonic',
    descripcion: 'Foami impreso de Sonic, el erizo azul más rápido. Versión A. Tamaño dulcero.',
  },
  {
    nombre: 'Sonic B',
    archivo: 'Sonic B.jpeg',
    stock: 2,
    personaje: 'Sonic',
    descripcion: 'Foami impreso de Sonic, el erizo azul más rápido. Versión B. Tamaño dulcero.',
  },
  {
    nombre: 'Luigi',
    archivo: 'Luigi.jpeg',
    stock: 3,
    personaje: 'Luigi',
    descripcion: 'Foami impreso de Luigi, el plomero verde del Reino Champiñón. Tamaño dulcero.',
  },
  {
    nombre: 'Yoshi',
    archivo: 'Yoshi.jpeg',
    stock: 1,
    personaje: 'Yoshi',
    descripcion: 'Foami impreso de Yoshi, el dinosaurio del Reino Champiñón. Tamaño dulcero.',
  },
  {
    nombre: 'Yoshi con huevo',
    archivo: 'Yoshi con huevo.jpeg',
    stock: 3,
    personaje: 'Yoshi',
    descripcion: 'Foami impreso de Yoshi cargando un huevo. Tamaño dulcero.',
  },
  {
    nombre: 'Bowser',
    archivo: 'Bowser.jpeg',
    stock: 6,
    personaje: 'Bowser',
    descripcion: 'Foami impreso de Bowser, el rey koopa del Reino Champiñón. Tamaño dulcero.',
  },
  {
    nombre: 'Planta piraña',
    archivo: 'Planta piraña.jpeg',
    stock: 7,
    personaje: 'Planta piraña',
    descripcion: 'Foami impreso de la planta piraña del Reino Champiñón. Tamaño dulcero.',
  },
  {
    nombre: 'Mario',
    archivo: 'Mario.jpeg',
    stock: 5,
    personaje: 'Mario',
    descripcion:
      'Foami impreso de Mario, el plomero más famoso del Reino Champiñón. Tamaño dulcero.',
  },
  {
    nombre: 'Minion',
    archivo: 'Minion.jpeg',
    stock: 7,
    personaje: 'Minion',
    descripcion:
      'Foami impreso de un Minion, los pequeños amarillos de Mi Villano Favorito. Tamaño dulcero.',
  },
  {
    nombre: 'Barbie',
    archivo: 'Barbie.jpeg',
    stock: 7,
    personaje: 'Barbie',
    descripcion: 'Foami impreso de Barbie, ícono pop de Mattel. Tamaño dulcero.',
  },
  {
    nombre: 'Supergirl',
    archivo: 'Supergirl.jpeg',
    stock: 1,
    personaje: 'Supergirl',
    descripcion: 'Foami impreso de Supergirl, la heroína kryptoniana. Tamaño dulcero.',
  },
  {
    nombre: 'Wonder Woman',
    archivo: 'Wonder Woman.jpeg',
    stock: 2,
    personaje: 'Wonder Woman',
    descripcion: 'Foami impreso de Wonder Woman, la princesa amazona. Tamaño dulcero.',
  },
  {
    nombre: 'Optimus Prime',
    archivo: 'Optimus Prime.jpeg',
    stock: 3,
    personaje: 'Optimus Prime',
    descripcion: 'Foami impreso de Optimus Prime, líder Autobot de Transformers. Tamaño dulcero.',
  },
  {
    nombre: 'Bumble Bee',
    archivo: 'Bumbleblee.jpeg',
    stock: 3,
    personaje: 'Bumble Bee',
    descripcion:
      'Foami impreso de Bumble Bee, el Autobot amarillo de Transformers. Tamaño dulcero.',
  },
  {
    nombre: 'Rapta pantallas',
    archivo: 'Rapta pantallas.jpeg',
    stock: 4,
    personaje: 'Rapta pantallas',
    descripcion:
      'Foami impreso de Rapta pantallas, personaje de Ralph rompe Internet. Tamaño dulcero.',
  },
  {
    nombre: 'Sheriff Cars',
    archivo: 'Sheriff Cars.jpeg',
    stock: 2,
    personaje: 'Sheriff',
    descripcion: 'Foami impreso del Sheriff de Radiator Springs, de Cars. Tamaño dulcero.',
  },
  {
    nombre: 'Mack Camión Cars',
    archivo: 'Mack camión Cars.jpeg',
    stock: 2,
    personaje: 'Mack',
    descripcion: 'Foami impreso de Mack, el camión transportista de Cars. Tamaño dulcero.',
  },
  {
    nombre: 'Rayo McQueen',
    archivo: 'Rayo Mcqueen.jpeg',
    stock: 1,
    personaje: 'Rayo McQueen',
    descripcion:
      'Foami impreso de Rayo McQueen, el coche de carreras estrella de Cars. Tamaño dulcero.',
  },
];

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function softDeleteAllVisible() {
  console.log('▸ Soft delete de productos visibles…');
  const { data, error } = await supabase
    .from('producto')
    .update({ oculto: true })
    .eq('oculto', false)
    .select('id_producto');
  if (error) throw error;
  console.log(`  ${data?.length ?? 0} productos marcados como ocultos`);
}

async function uploadImage(filename, productSlug) {
  const filePath = path.join(IMAGES_DIR, filename);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Imagen no encontrada: ${filePath}`);
  }
  const buffer = fs.readFileSync(filePath);
  const ext = path.extname(filename).toLowerCase() || '.jpeg';
  const storagePath = `${STORAGE_PREFIX}/${productSlug}${ext}`;

  const { error } = await supabase.storage.from(BUCKET).upload(storagePath, buffer, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (error) throw error;
  return storagePath;
}

async function createProductoWithSubtable(producto, storagePath) {
  const { data, error } = await supabase.rpc('create_product_with_subtable', {
    p_tipo: 'F',
    p_nombre: producto.nombre,
    p_descripcion: producto.descripcion,
    p_precio: PRECIO,
    p_stock: producto.stock,
    p_imagen: storagePath,
    p_oculto: false,
    p_tamano: 'D',
    p_coloreado: 'I',
    p_temporada: null,
    p_personaje: producto.personaje,
    p_didactico: false,
    p_termoformado: false,
    p_molde: false,
    p_pliegos: false,
    p_mural: false,
    p_grado: null,
    p_tipo_libro: null,
    p_editorial: null,
    p_tipo_didactico: null,
  });
  if (error) throw error;
  return data; // id_producto
}

async function attachGallery(idProducto, storagePath) {
  const { error } = await supabase
    .from('producto_imagen')
    .insert([{ id_producto: idProducto, storage_path: storagePath, orden: 0 }]);
  if (error) throw error;
}

async function run() {
  console.log(`Seed de ${PRODUCTOS.length} productos dulceros`);
  console.log(`Imágenes desde: ${IMAGES_DIR}`);
  console.log('');

  await softDeleteAllVisible();
  console.log('');

  let success = 0;
  let failed = 0;

  for (const producto of PRODUCTOS) {
    const slug = slugify(producto.nombre);
    try {
      const storagePath = await uploadImage(producto.archivo, slug);
      const idProducto = await createProductoWithSubtable(producto, storagePath);
      await attachGallery(idProducto, storagePath);
      console.log(`  ✓ ${producto.nombre.padEnd(28)} (#${idProducto}, stock ${producto.stock})`);
      success += 1;
    } catch (err) {
      console.error(`  ✗ ${producto.nombre.padEnd(28)} → ${err.message}`);
      failed += 1;
    }
  }

  console.log('');
  console.log(`Listo. ${success} creados, ${failed} fallidos.`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
