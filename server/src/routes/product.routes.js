const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const upload = require('../middleware/upload.middleware');
const {
  uploadProductImage,
  deleteProductImages,
  MAX_GALLERY_IMAGES,
} = require('../services/storage.service');
const { createProductSchema } = require('../schemas/product.schema');
const {
  getProductos,
  getProductoById,
  createProducto,
  updateProducto,
  getProductoGalleryRows,
  replaceProductGallery,
} = require('../services/product.service');
const { supabaseAdmin } = require('../config/supabase');

// Helper: parse "imagenes_existentes" — JSON string del form con los storage_paths
// en el orden final que el usuario quiere conservar. Si el form no lo envía,
// asumimos que el usuario borró todas las existentes.
function parseExistingGallery(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return [];
  }
  try {
    const parsed = typeof rawValue === 'string' ? JSON.parse(rawValue) : rawValue;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => typeof entry === 'string' && entry.length > 0);
  } catch {
    return [];
  }
}

const router = express.Router();

/**
 * @swagger
 * /api/productos:
 *   get:
 *     tags: [Productos]
 *     summary: Listar productos del inventario con paginación
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, minimum: 1, maximum: 100 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0, minimum: 0 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Buscar por nombre de producto
 *       - in: query
 *         name: tipo
 *         schema: { type: string, enum: [F, L, D, M] }
 *         description: F=Foami, L=Libro, D=Didáctico, M=Mandil
 *     responses:
 *       200:
 *         description: Lista paginada de productos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items: { type: object }
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total: { type: integer }
 *                     limit: { type: integer }
 *                     offset: { type: integer }
 *                     hasMore: { type: boolean }
 */
// Expone el flujo operativo del inventario: listar, consultar detalle, crear, editar y ocultar.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : undefined;
    const { tipo } = req.query;

    const validTypes = ['F', 'L', 'D', 'M'];
    const tipoFilter = typeof tipo === 'string' && validTypes.includes(tipo) ? tipo : undefined;

    const { productos, total } = await getProductos({
      limit,
      offset,
      search: search || undefined,
      tipo: tipoFilter,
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
 * /api/productos/{id}:
 *   get:
 *     tags: [Productos]
 *     summary: Obtener detalle de un producto
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Producto con sus datos específicos por tipo
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Producto no encontrado
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID inválido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const producto = await getProductoById(id);
    res.json({ data: producto });
  }),
);

/**
 * @swagger
 * /api/productos:
 *   post:
 *     tags: [Productos]
 *     summary: Crear un producto nuevo
 *     description: |
 *       Acepta `multipart/form-data`. El campo `tipo` determina qué campos adicionales son obligatorios.
 *       - **F (Foami)**: tamano (CH/M/G/D), coloreado (A/I). RN-10: si coloreado=A solo tamanos M/G.
 *       - **L (Libro)**: grado (1-6), tipo_libro (A/L).
 *       - **D (Didáctico)**: tipo_didactico.
 *       - **M (Mandil)**: solo campos base.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [tipo, nombre_producto, precio]
 *             properties:
 *               tipo: { type: string, enum: [F, L, D, M] }
 *               nombre_producto: { type: string }
 *               descripcion: { type: string }
 *               precio: { type: number, minimum: 0 }
 *               stock: { type: integer, minimum: 0, default: 0 }
 *               oculto: { type: boolean, default: false }
 *               tamano: { type: string, enum: [CH, M, G, D], description: Solo tipo F }
 *               coloreado: { type: string, enum: [A, I], description: Solo tipo F }
 *               temporada: { type: string, description: Solo tipo F }
 *               personaje: { type: string, description: Solo tipo F }
 *               didactico: { type: boolean, description: Solo tipo F }
 *               termoformado: { type: boolean, description: Solo tipo F }
 *               molde: { type: boolean, description: Solo tipo F }
 *               pliegos: { type: boolean, description: Solo tipo F }
 *               mural: { type: boolean, description: Solo tipo F }
 *               grado: { type: integer, minimum: 1, maximum: 6, description: Solo tipo L }
 *               tipo_libro: { type: string, enum: [A, L], description: Solo tipo L }
 *               editorial: { type: string, description: Solo tipo L }
 *               tipo_didactico: { type: string, description: Solo tipo D }
 *               imagenes:
 *                 type: array
 *                 items: { type: string, format: binary }
 *                 description: Hasta 5 imágenes. La primera se usa como portada.
 *     responses:
 *       201:
 *         description: Producto creado
 *       400:
 *         description: Error de validación
 */
router.post(
  '/',
  upload.array('imagenes', MAX_GALLERY_IMAGES),
  asyncHandler(async (req, res) => {
    // FormData llega como texto; aqui se hace la coercion minima antes de validar.
    const body = { ...req.body };
    // Coerce numeric strings
    if (body.precio !== undefined) body.precio = Number(body.precio);
    if (body.stock !== undefined) body.stock = Number(body.stock);
    // Coerce boolean strings
    ['oculto', 'didactico', 'termoformado', 'molde', 'pliegos', 'mural'].forEach((key) => {
      if (body[key] !== undefined) body[key] = body[key] === 'true' || body[key] === true;
    });

    const result = createProductSchema.safeParse(body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos inválidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const files = Array.isArray(req.files) ? req.files.slice(0, MAX_GALLERY_IMAGES) : [];
    if (files.length === 0) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Se requiere al menos una imagen del producto',
        },
      });
    }

    const idProducto = await createProducto(result.data);

    // Upload de todas las imágenes en paralelo. El primer path va como cover.
    if (files.length > 0) {
      try {
        const uploadResults = await Promise.all(
          files.map((file) => uploadProductImage({ file, productId: idProducto })),
        );
        const orderedPaths = uploadResults.map((r) => r.path);
        await replaceProductGallery(idProducto, orderedPaths);
      } catch {
        // Product created but image upload failed — non-blocking
      }
    }

    const producto = await getProductoById(idProducto);
    return res.status(201).json({ data: producto });
  }),
);

/**
 * @swagger
 * /api/productos/{id}:
 *   put:
 *     tags: [Productos]
 *     summary: Actualizar un producto completo
 *     description: |
 *       Acepta `multipart/form-data`. Mismas reglas de tipo que POST.
 *       Para la galería:
 *       - `imagenes_existentes`: JSON array de storage_paths a conservar (en orden final).
 *       - `imagenes`: archivos nuevos a agregar.
 *       - `imagenes_nuevas_posiciones`: JSON array de índices donde insertar los nuevos archivos.
 *       Si no se envía ningún campo de galería, se conserva la galería actual.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [tipo, nombre_producto, precio]
 *             properties:
 *               tipo: { type: string, enum: [F, L, D, M] }
 *               nombre_producto: { type: string }
 *               descripcion: { type: string }
 *               precio: { type: number }
 *               stock: { type: integer }
 *               oculto: { type: boolean }
 *               imagenes_existentes: { type: string, description: JSON array de storage_paths a conservar }
 *               imagenes_nuevas_posiciones: { type: string, description: JSON array de índices de inserción }
 *               imagenes:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Producto actualizado
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Producto no encontrado
 */
router.put(
  '/:id',
  upload.array('imagenes', MAX_GALLERY_IMAGES),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      const err = new Error('ID inválido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const existingProduct = await getProductoById(id);

    // Igual que en create, multipart requiere coercion previa a Zod.
    const body = { ...req.body };
    if (body.precio !== undefined) body.precio = Number(body.precio);
    if (body.stock !== undefined) body.stock = Number(body.stock);

    ['oculto', 'didactico', 'termoformado', 'molde', 'pliegos', 'mural'].forEach((key) => {
      if (body[key] !== undefined) body[key] = body[key] === 'true' || body[key] === true;
    });

    const result = createProductSchema.safeParse(body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Datos inválidos',
          details: result.error.flatten().fieldErrors,
        },
      });
    }

    const productData = result.data;

    // --- Reconciliación de galería ---
    // El frontend manda:
    //   - `imagenes_existentes`: JSON array de storage_paths que debe conservar (en orden final)
    //   - `imagenes`: archivos nuevos (multer .array)
    //   - `imagenes_nuevas_posiciones`: JSON array de índices donde insertar cada nuevo archivo
    //     en el array final. Si no viene, los nuevos se appendean al final.
    //
    // Si ningún campo relacionado con galería viene en el body, conservamos la galería tal cual.

    const galleryFieldsPresent =
      req.body.imagenes_existentes !== undefined || (req.files && req.files.length > 0);

    if (galleryFieldsPresent) {
      const keepPaths = parseExistingGallery(req.body.imagenes_existentes);

      // Sube los nuevos archivos en paralelo
      const files = Array.isArray(req.files) ? req.files.slice(0, MAX_GALLERY_IMAGES) : [];
      const uploadedPaths = files.length
        ? (await Promise.all(files.map((file) => uploadProductImage({ file, productId: id })))).map(
            (r) => r.path,
          )
        : [];

      // Posiciones opcionales para intercalar nuevos con existentes
      let finalPaths;
      const positionsRaw = req.body.imagenes_nuevas_posiciones;
      if (positionsRaw && uploadedPaths.length > 0) {
        try {
          const positions = JSON.parse(positionsRaw);
          if (Array.isArray(positions) && positions.length === uploadedPaths.length) {
            const slots = [...keepPaths];
            positions.forEach((pos, idx) => {
              const insertAt = Math.min(Math.max(Number(pos) || 0, 0), slots.length);
              slots.splice(insertAt, 0, uploadedPaths[idx]);
            });
            finalPaths = slots;
          }
        } catch {
          finalPaths = undefined;
        }
      }
      if (!finalPaths) {
        finalPaths = [...keepPaths, ...uploadedPaths];
      }

      // Cap al máximo
      finalPaths = finalPaths.slice(0, MAX_GALLERY_IMAGES);

      if (finalPaths.length === 0) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Se requiere al menos una imagen del producto',
          },
        });
      }

      // Determinar qué storage_paths borrar (los que estaban antes y ya no están)
      const previousGallery = await getProductoGalleryRows(id);
      const previousPaths = previousGallery.map((row) => row.storage_path);
      const toDelete = previousPaths.filter((p) => !finalPaths.includes(p));

      await replaceProductGallery(id, finalPaths);

      if (toDelete.length > 0) {
        try {
          await deleteProductImages(toDelete);
        } catch {
          // Cleanup failure is non-blocking — rows in DB are already gone
        }
      }

      productData.imagen = finalPaths[0] || null;
    } else {
      // Sin cambios de galería: conservar cover actual
      productData.imagen = existingProduct.imagen;
    }

    const producto = await updateProducto(id, productData);

    return res.json({ data: producto });
  }),
);
/**
 * @swagger
 * /api/productos/{id}/visibility:
 *   patch:
 *     tags: [Productos]
 *     summary: Alternar visibilidad de un producto (oculto/visible)
 *     description: Toggle rápido. No requiere body. Invierte el valor actual de `oculto`.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Visibilidad actualizada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 oculto: { type: boolean }
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Producto no encontrado
 */
// Accion rapida usada desde la tabla para alternar visibilidad sin reabrir el formulario.
router.patch(
  '/:id/visibility',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      const err = new Error('ID inválido');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const producto = await getProductoById(id);
    const nuevoOculto = !producto.oculto;

    const { error } = await supabaseAdmin
      .from('producto')
      .update({ oculto: nuevoOculto })
      .eq('id_producto', id);
    if (error) throw error;

    res.json({ oculto: nuevoOculto });
  }),
);

module.exports = router;
