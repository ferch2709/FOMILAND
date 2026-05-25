const { supabaseAdmin } = require('../config/supabase');

const BUCKET = 'productos';
const FOAMI_USE_FLAGS = ['didactico', 'termoformado', 'molde', 'pliegos', 'mural'];

// Encapsula como el dominio "producto" se reparte entre tabla base, subtablas y storage.
function getImageUrl(imagePath) {
  if (!imagePath) return null;
  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(imagePath);
  return data.publicUrl;
}

function uniqueValues(values) {
  return [
    ...new Set(values.filter((value) => value !== null && value !== undefined && value !== '')),
  ];
}

function buildImageGallery(producto, galleryRows) {
  if (Array.isArray(galleryRows) && galleryRows.length > 0) {
    const imagenes = galleryRows
      .slice()
      .sort((a, b) => a.orden - b.orden)
      .map((row) => ({
        id: row.id_imagen,
        url: getImageUrl(row.storage_path),
        alt: producto.nombre_producto,
        storage_path: row.storage_path,
        orden: row.orden,
      }))
      .filter((img) => img.url);

    return {
      imagen_url: imagenes[0]?.url ?? getImageUrl(producto.imagen),
      imagenes,
    };
  }

  // Fallback to legacy single-image cover if no gallery rows are loaded.
  const imageUrl = getImageUrl(producto.imagen);
  if (!imageUrl) {
    return { imagen_url: null, imagenes: [] };
  }

  return {
    imagen_url: imageUrl,
    imagenes: [
      {
        id: `principal-${producto.id_producto}`,
        url: imageUrl,
        alt: producto.nombre_producto,
        storage_path: producto.imagen,
        orden: 0,
      },
    ],
  };
}

async function getProductoGalleryRows(idProducto) {
  const { data, error } = await supabaseAdmin
    .from('producto_imagen')
    .select('id_imagen, storage_path, orden')
    .eq('id_producto', idProducto)
    .order('orden', { ascending: true });

  if (error) throw error;
  return data || [];
}

async function getProductSubcategory(producto) {
  const subtable = { F: 'foami', L: 'libro', D: 'didactico', M: 'mandil' }[producto.tipo];

  if (!subtable) {
    return null;
  }

  const { data, error } = await supabaseAdmin
    .from(subtable)
    .select('*')
    .eq('id_producto', producto.id_producto)
    .maybeSingle();

  if (error) throw error;

  if (producto.tipo === 'L' && data) {
    return {
      ...data,
      tipo_libro: data.tipo_libro ?? data.tipo ?? null,
    };
  }

  if (producto.tipo === 'D' && data) {
    return {
      ...data,
      tipo_didactico: data.tipo_didactico ?? data.tipo ?? null,
    };
  }

  return data ?? null;
}

async function getProductoDetail(id, { onlyVisible = false } = {}) {
  let query = supabaseAdmin.from('producto').select('*').eq('id_producto', id);

  if (onlyVisible) {
    query = query.eq('oculto', false);
  }

  const { data: producto, error } = await query.single();

  if (error || !producto) {
    const err = new Error('Producto no encontrado');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const [subcategoria, galleryRows] = await Promise.all([
    getProductSubcategory(producto),
    getProductoGalleryRows(producto.id_producto),
  ]);
  const gallery = buildImageGallery(producto, galleryRows);

  return {
    ...producto,
    ...gallery,
    subcategoria,
  };
}

async function getVisibleProductIdsByType(tipo) {
  if (!tipo) return [];

  const { data, error } = await supabaseAdmin
    .from('producto')
    .select('id_producto')
    .eq('oculto', false)
    .eq('tipo', tipo);

  if (error) throw error;

  return data.map((row) => row.id_producto);
}

async function getInventorySubcategorias(productos) {
  if (productos.length === 0) return new Map();

  const idsByType = {
    F: [],
    L: [],
    D: [],
    M: [],
  };

  productos.forEach((producto) => {
    if (idsByType[producto.tipo]) {
      idsByType[producto.tipo].push(producto.id_producto);
    }
  });

  const queries = [
    idsByType.F.length > 0 && {
      query: supabaseAdmin.from('foami').select('*').in('id_producto', idsByType.F),
    },
    idsByType.L.length > 0 && {
      query: supabaseAdmin.from('libro').select('*').in('id_producto', idsByType.L),
    },
    idsByType.D.length > 0 && {
      query: supabaseAdmin.from('didactico').select('*').in('id_producto', idsByType.D),
    },
    idsByType.M.length > 0 && {
      query: supabaseAdmin.from('mandil').select('*').in('id_producto', idsByType.M),
    },
  ].filter(Boolean);

  const subcategorias = await Promise.all(
    queries.map(async ({ query }) => {
      const { data, error } = await query;
      if (error) throw error;
      return data;
    }),
  );

  return new Map(subcategorias.flat().map((row) => [row.id_producto, row]));
}

async function getProductos({ limit = 20, offset = 0, search, tipo } = {}) {
  let query = supabaseAdmin.from('producto').select('*', { count: 'exact' });

  if (search) {
    query = query.ilike('nombre_producto', `%${search}%`);
  }

  if (tipo) {
    query = query.eq('tipo', tipo);
  }

  query = query.order('nombre_producto', { ascending: true }).range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw error;

  const subcategoriasMap = await getInventorySubcategorias(data);

  const productos = data.map((p) => {
    let sub = subcategoriasMap.get(p.id_producto) ?? null;
    let detail = null;

    if (sub) {
      if (p.tipo === 'F') detail = sub.tamano;
      if (p.tipo === 'L') {
        sub = { ...sub, tipo_libro: sub.tipo_libro ?? sub.tipo ?? null };
        detail = sub.tipo;
      }
      if (p.tipo === 'D') {
        sub = { ...sub, tipo_didactico: sub.tipo_didactico ?? sub.tipo ?? null };
        detail = sub.tipo;
      }
      if (p.tipo === 'M') detail = sub.talla;
    }

    return {
      ...p,
      detalle_inventario: detail,
      subcategoria: sub,
      imagen_url: getImageUrl(p.imagen),
    };
  });

  return { productos, total: count };
}

async function getCatalogFacets(tipo) {
  if (!tipo || tipo === 'M') {
    return {};
  }

  const visibleIds = await getVisibleProductIdsByType(tipo);

  if (visibleIds.length === 0) {
    return {};
  }

  if (tipo === 'F') {
    const { data, error } = await supabaseAdmin
      .from('foami')
      .select(
        'tamano, coloreado, temporada, personaje, didactico, termoformado, molde, pliegos, mural',
      )
      .in('id_producto', visibleIds);

    if (error) throw error;

    return {
      tamano: uniqueValues(data.map((row) => row.tamano)),
      coloreado: uniqueValues(data.map((row) => row.coloreado)),
      temporada: uniqueValues(data.map((row) => row.temporada)).sort((a, b) => a.localeCompare(b)),
      personaje: uniqueValues(data.map((row) => row.personaje)).sort((a, b) => a.localeCompare(b)),
      uso: FOAMI_USE_FLAGS.filter((flag) => data.some((row) => row[flag])),
    };
  }

  if (tipo === 'L') {
    const { data, error } = await supabaseAdmin
      .from('libro')
      .select('tipo, grado, editorial')
      .in('id_producto', visibleIds);

    if (error) throw error;

    return {
      tipo_libro: uniqueValues(data.map((row) => row.tipo)),
      grado: uniqueValues(data.map((row) => row.grado)).sort((a, b) => a - b),
      editorial: uniqueValues(data.map((row) => row.editorial)).sort((a, b) => a.localeCompare(b)),
    };
  }

  if (tipo === 'D') {
    const { data, error } = await supabaseAdmin
      .from('didactico')
      .select('tipo')
      .in('id_producto', visibleIds);

    if (error) throw error;

    return {
      tipo_didactico: uniqueValues(data.map((row) => row.tipo)).sort((a, b) => a.localeCompare(b)),
    };
  }

  return {};
}

async function getCatalogSubtypeProductIds(tipo, filters = {}) {
  if (tipo === 'F') {
    const hasFoamiFilters =
      filters.tamano?.length ||
      filters.coloreado?.length ||
      filters.temporada?.length ||
      filters.personaje?.length ||
      filters.uso?.length;

    if (!hasFoamiFilters) {
      return null;
    }

    let query = supabaseAdmin.from('foami').select('id_producto');

    if (filters.tamano?.length) {
      query = query.in('tamano', filters.tamano);
    }

    if (filters.coloreado?.length) {
      query = query.in('coloreado', filters.coloreado);
    }

    if (filters.temporada?.length) {
      query = query.in('temporada', filters.temporada);
    }

    if (filters.personaje?.length) {
      query = query.in('personaje', filters.personaje);
    }

    (filters.uso || []).forEach((flag) => {
      query = query.eq(flag, true);
    });

    const { data, error } = await query;

    if (error) throw error;

    return data.map((row) => row.id_producto);
  }

  if (tipo === 'L') {
    const hasLibroFilters =
      filters.tipo_libro?.length || filters.grado?.length || filters.editorial?.length;

    if (!hasLibroFilters) {
      return null;
    }

    let query = supabaseAdmin.from('libro').select('id_producto');

    if (filters.tipo_libro?.length) {
      query = query.in('tipo', filters.tipo_libro);
    }

    if (filters.grado?.length) {
      query = query.in('grado', filters.grado);
    }

    if (filters.editorial?.length) {
      query = query.in('editorial', filters.editorial);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data.map((row) => row.id_producto);
  }

  if (tipo === 'D') {
    if (!filters.tipo_didactico?.length) {
      return null;
    }

    const { data, error } = await supabaseAdmin
      .from('didactico')
      .select('id_producto')
      .in('tipo', filters.tipo_didactico);

    if (error) throw error;

    return data.map((row) => row.id_producto);
  }

  return null;
}

async function getCatalogProductos({
  limit = 20,
  offset = 0,
  search,
  tipo,
  filters = {},
  exclude,
} = {}) {
  let query = supabaseAdmin
    .from('producto')
    .select('id_producto, nombre_producto, tipo, precio, stock, imagen', { count: 'exact' })
    .eq('oculto', false);

  const subtypeIds = await getCatalogSubtypeProductIds(tipo, filters);

  if (Array.isArray(subtypeIds)) {
    if (subtypeIds.length === 0) {
      return { productos: [], total: 0 };
    }

    query = query.in('id_producto', subtypeIds);
  }

  if (search) {
    query = query.ilike('nombre_producto', `%${search}%`);
  }

  if (tipo) {
    query = query.eq('tipo', tipo);
  }

  if (Number.isInteger(exclude)) {
    query = query.neq('id_producto', exclude);
  }

  query = query.order('nombre_producto', { ascending: true }).range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw error;

  const subcategoriasMap = await getInventorySubcategorias(data);

  const productos = data.map((producto) => {
    let sub = subcategoriasMap.get(producto.id_producto) ?? null;
    let detail = null;

    if (sub) {
      if (producto.tipo === 'F') detail = sub.tamano;
      if (producto.tipo === 'L') {
        sub = { ...sub, tipo_libro: sub.tipo_libro ?? sub.tipo ?? null };
        detail = sub.tipo;
      }
      if (producto.tipo === 'D') {
        sub = { ...sub, tipo_didactico: sub.tipo_didactico ?? sub.tipo ?? null };
        detail = sub.tipo;
      }
      if (producto.tipo === 'M') detail = sub.talla;
    }

    return {
      id_producto: producto.id_producto,
      nombre_producto: producto.nombre_producto,
      tipo: producto.tipo,
      detalle_inventario: detail,
      subcategoria: sub,
      precio: producto.precio,
      stock: producto.stock,
      ...buildImageGallery(producto),
    };
  });

  return { productos, total: count };
}

async function getProductoById(id) {
  return getProductoDetail(id);
}

async function getCatalogProductoById(id) {
  return getProductoDetail(id, { onlyVisible: true });
}

async function createProducto(data) {
  // La creacion multi-tabla vive en PostgreSQL para mantener atomicidad.
  const { data: result, error } = await supabaseAdmin.rpc('create_product_with_subtable', {
    p_tipo: data.tipo,
    p_nombre: data.nombre_producto,
    p_descripcion: data.descripcion || null,
    p_precio: data.precio,
    p_stock: data.stock ?? 0,
    p_imagen: data.imagen || null,
    p_oculto: data.oculto ?? false,
    p_tamano: data.tamano || null,
    p_coloreado: data.coloreado || null,
    p_temporada: data.temporada || null,
    p_personaje: data.personaje || null,
    p_didactico: data.didactico ?? false,
    p_termoformado: data.termoformado ?? false,
    p_molde: data.molde ?? false,
    p_pliegos: data.pliegos ?? false,
    p_mural: data.mural ?? false,
    p_grado: data.grado != null ? String(data.grado) : null,
    p_tipo_libro: data.tipo_libro || null,
    p_editorial: data.editorial || null,
    p_tipo_didactico: data.tipo_didactico || null,
    p_talla: data.talla || null,
  });

  if (error) throw error;
  return result; // id_producto (bigint)
}

async function updateProducto(id, data) {
  // La edicion tambien depende de una RPC porque puede tocar varias tablas.
  const { error } = await supabaseAdmin.rpc('update_product_with_subtable', {
    p_id_producto: id,
    p_tipo: data.tipo,
    p_nombre: data.nombre_producto,
    p_descripcion: data.descripcion || null,
    p_precio: data.precio,
    p_stock: data.stock ?? 0,
    p_imagen: data.imagen || null,
    p_oculto: data.oculto ?? false,
    p_tamano: data.tamano || null,
    p_coloreado: data.coloreado || null,
    p_temporada: data.temporada || null,
    p_personaje: data.personaje || null,
    p_didactico: data.didactico ?? false,
    p_termoformado: data.termoformado ?? false,
    p_molde: data.molde ?? false,
    p_pliegos: data.pliegos ?? false,
    p_mural: data.mural ?? false,
    p_grado: data.grado != null ? String(data.grado) : null,
    p_tipo_libro: data.tipo_libro || null,
    p_editorial: data.editorial || null,
    p_tipo_didactico: data.tipo_didactico || null,
    p_talla: data.talla || null,
  });

  if (error) throw error;

  // Retornar producto actualizado con subcategoria y URL de imagen
  return getProductoById(id);
}

async function replaceProductGallery(idProducto, orderedStoragePaths) {
  // orderedStoragePaths: string[] — ya en el orden final (index 0 = cover).
  // Estrategia: borramos todas las filas existentes y reinsertamos.
  // Para <= 5 imágenes el coste es trivial y evita lógica de diffing frágil.

  const { error: deleteError } = await supabaseAdmin
    .from('producto_imagen')
    .delete()
    .eq('id_producto', idProducto);

  if (deleteError) throw deleteError;

  if (!Array.isArray(orderedStoragePaths) || orderedStoragePaths.length === 0) {
    // Sin galería: limpiar también el cover legacy
    await supabaseAdmin.from('producto').update({ imagen: null }).eq('id_producto', idProducto);
    return;
  }

  const rows = orderedStoragePaths.map((storagePath, index) => ({
    id_producto: idProducto,
    storage_path: storagePath,
    orden: index,
  }));

  const { error: insertError } = await supabaseAdmin.from('producto_imagen').insert(rows);
  if (insertError) throw insertError;

  // Sync producto.imagen con la primera imagen para listados rápidos
  await supabaseAdmin
    .from('producto')
    .update({ imagen: orderedStoragePaths[0] })
    .eq('id_producto', idProducto);
}

module.exports = {
  getProductos,
  getCatalogFacets,
  getCatalogProductos,
  getCatalogProductoById,
  getProductoById,
  createProducto,
  updateProducto,
  getProductoGalleryRows,
  replaceProductGallery,
};
