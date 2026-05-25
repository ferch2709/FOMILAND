const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const {
  getCatalogFacets,
  getCatalogProductoById,
  getCatalogProductos,
} = require('../services/product.service');

const router = express.Router();

const VALID_TYPES = ['F', 'L', 'D', 'M'];
const FOAMI_USE_FLAGS = ['didactico', 'termoformado', 'molde', 'pliegos', 'mural'];

function parseListParam(value, normalizer = (item) => item) {
  if (typeof value !== 'string') return [];

  return [
    ...new Set(
      value
        .split(',')
        .map((item) => normalizer(item.trim()))
        .filter(Boolean),
    ),
  ];
}

function parseTipoFilter(req) {
  const { tipo } = req.query;

  if (typeof tipo === 'string' && VALID_TYPES.includes(tipo)) {
    return tipo;
  }

  if (
    req.query.tamano ||
    req.query.coloreado ||
    req.query.temporada ||
    req.query.personaje ||
    FOAMI_USE_FLAGS.some((flag) => req.query[flag] === 'true')
  ) {
    return 'F';
  }

  if (req.query.tipo_libro || req.query.grado || req.query.editorial) {
    return 'L';
  }

  if (req.query.tipo_didactico) {
    return 'D';
  }

  return undefined;
}

function getCatalogFilters(req) {
  return {
    tamano: parseListParam(req.query.tamano),
    coloreado: parseListParam(req.query.coloreado),
    temporada: parseListParam(req.query.temporada),
    personaje: parseListParam(req.query.personaje),
    uso: FOAMI_USE_FLAGS.filter((flag) => req.query[flag] === 'true'),
    tipo_libro: parseListParam(req.query.tipo_libro),
    grado: parseListParam(req.query.grado, (item) => {
      const value = Number(item);
      return Number.isInteger(value) ? value : null;
    }),
    editorial: parseListParam(req.query.editorial),
    tipo_didactico: parseListParam(req.query.tipo_didactico),
  };
}

function parseExcludeParam(req) {
  const exclude = parseInt(req.query.exclude, 10);
  return Number.isInteger(exclude) ? exclude : undefined;
}

/**
 * @swagger
 * /api/catalogo/facetas:
 *   get:
 *     tags: [Catálogo]
 *     summary: Obtener valores disponibles para filtros del catálogo
 *     security: []
 *     description: Devuelve los valores únicos para los filtros según el tipo de producto. Si no se pasa `tipo` (ni filtros implícitos), devuelve `{}`.
 *     parameters:
 *       - in: query
 *         name: tipo
 *         schema: { type: string, enum: [F, L, D, M] }
 *         description: Tipo de producto. También se puede inferir enviando filtros específicos del tipo.
 *     responses:
 *       200:
 *         description: Objeto con los valores disponibles por faceta (tamano, coloreado, temporada, etc.)
 */
router.get(
  '/facetas',
  asyncHandler(async (req, res) => {
    const tipo = parseTipoFilter(req);

    if (!tipo) {
      return res.json({ data: {} });
    }

    const data = await getCatalogFacets(tipo);
    return res.json({ data });
  }),
);

/**
 * @swagger
 * /api/catalogo:
 *   get:
 *     tags: [Catálogo]
 *     summary: Listar productos visibles del catálogo público
 *     security: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 12, minimum: 1, maximum: 100 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: tipo
 *         schema: { type: string, enum: [F, L, D, M] }
 *       - in: query
 *         name: exclude
 *         schema: { type: integer }
 *         description: ID de producto a excluir de los resultados
 *       - in: query
 *         name: tamano
 *         schema: { type: string }
 *         description: Valores separados por coma (CH,M,G,D). Solo tipo F.
 *       - in: query
 *         name: coloreado
 *         schema: { type: string }
 *         description: Valores separados por coma (A,I). Solo tipo F.
 *       - in: query
 *         name: temporada
 *         schema: { type: string }
 *       - in: query
 *         name: personaje
 *         schema: { type: string }
 *       - in: query
 *         name: tipo_libro
 *         schema: { type: string }
 *         description: Valores separados por coma (A,L). Solo tipo L.
 *       - in: query
 *         name: grado
 *         schema: { type: string }
 *         description: Valores separados por coma (1-6). Solo tipo L.
 *       - in: query
 *         name: editorial
 *         schema: { type: string }
 *       - in: query
 *         name: tipo_didactico
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Lista paginada de productos visibles
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : undefined;
    const tipoFilter = parseTipoFilter(req);
    const filters = getCatalogFilters(req);
    const exclude = parseExcludeParam(req);

    const { productos, total } = await getCatalogProductos({
      limit,
      offset,
      search: search || undefined,
      tipo: tipoFilter,
      filters,
      exclude,
    });

    res.json({
      data: productos,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  }),
);

/**
 * @swagger
 * /api/catalogo/{id}:
 *   get:
 *     tags: [Catálogo]
 *     summary: Obtener detalle de un producto del catálogo público
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Producto visible con sus datos específicos por tipo
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Producto no encontrado o no visible
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID invalido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const producto = await getCatalogProductoById(id);
    res.json({ data: producto });
  }),
);

module.exports = router;
