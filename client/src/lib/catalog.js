import {
  COLOREADO_OPTIONS,
  FOAMI_SIZES,
  GRADO_LABELS,
  LIBRO_TIPOS,
  PRODUCT_TYPES,
} from './constants';

const FOAMI_USE_LABELS = {
  didactico: 'Didáctico',
  termoformado: 'Termoformado',
  molde: 'Molde',
  pliegos: 'Pliegos',
  mural: 'Mural',
};

export function createEmptyFacetState() {
  return {
    tamano: [],
    coloreado: [],
    temporada: [],
    personaje: [],
    uso: [],
    tipo_libro: [],
    grado: [],
  };
}

export function getCategoryLabel(type) {
  return PRODUCT_TYPES[type] || 'Inicio';
}

export { formatCurrency as formatPrice } from './currency';

// Convert a product name to a URL-safe slug (no accents, spaces → hyphens).
export function slugify(value) {
  if (!value) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// Build the URL slug for a product: "ariel-foami-1". The numeric id is always
// the last segment so we can extract it even if the name slug changes later.
export function getProductSlug(product) {
  if (!product) return '';
  const id = product.id_producto ?? product.id;
  const name = slugify(product.nombre_producto);
  return name ? `${name}-${id}` : String(id);
}

// Extract the numeric id from the end of a slug. Works for both new slugs
// ("ariel-foami-1") and legacy numeric-only routes ("1").
export function getProductIdFromSlug(slug) {
  if (!slug) return null;
  const match = String(slug).match(/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export function getInventoryDetailLabel(product) {
  if (!product?.detalle_inventario) return 'Sin detalle';

  if (product.tipo === 'F') {
    return FOAMI_SIZES[product.detalle_inventario] || product.detalle_inventario;
  }

  if (product.tipo === 'L') {
    return LIBRO_TIPOS[product.detalle_inventario] || product.detalle_inventario;
  }

  return product.detalle_inventario;
}

export function getProductImages(product) {
  if (Array.isArray(product?.imagenes) && product.imagenes.length > 0) {
    return product.imagenes;
  }

  if (!product?.imagen_url) {
    return [];
  }

  return [
    {
      id: `principal-${product.id_producto ?? 'producto'}`,
      url: product.imagen_url,
      alt: product.nombre_producto || 'Producto',
    },
  ];
}

export function getProductUsageFlags(product) {
  if (product?.tipo !== 'F' || !product?.subcategoria) {
    return [];
  }

  return Object.entries(FOAMI_USE_LABELS)
    .filter(([key]) => Boolean(product.subcategoria[key]))
    .map(([, label]) => label);
}

function pushSpec(specs, label, value) {
  if (value === null || value === undefined || value === '') {
    return;
  }

  specs.push({ label, value: String(value) });
}

export function getProductSpecs(product) {
  const specs = [];
  const subcategoria = product?.subcategoria || {};

  if (!product) {
    return specs;
  }

  if (product.tipo === 'F') {
    pushSpec(specs, 'Tamaño', FOAMI_SIZES[subcategoria.tamano] || subcategoria.tamano);
    pushSpec(
      specs,
      'Coloreado',
      COLOREADO_OPTIONS[subcategoria.coloreado] || subcategoria.coloreado,
    );
    pushSpec(specs, 'Temporada', subcategoria.temporada);
    pushSpec(specs, 'Personaje', subcategoria.personaje);
  }

  if (product.tipo === 'L') {
    pushSpec(
      specs,
      'Grado',
      subcategoria.grado ? (GRADO_LABELS[subcategoria.grado] ?? `${subcategoria.grado}°`) : null,
    );
    pushSpec(
      specs,
      'Tipo de libro',
      LIBRO_TIPOS[subcategoria.tipo_libro] || subcategoria.tipo_libro,
    );
    pushSpec(specs, 'Editorial', subcategoria.editorial);
  }

  if (product.tipo === 'D') {
    pushSpec(specs, 'Tipo', subcategoria.tipo_didactico);
  }

  return specs;
}
