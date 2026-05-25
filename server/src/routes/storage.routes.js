const express = require('express');
const uploadProductImage = require('../middleware/upload.middleware');
const {
  uploadProductImage: uploadToStorage,
  createSignedImageUrl,
} = require('../services/storage.service');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();

/**
 * @swagger
 * /api/storage/productos/{productId}/imagen:
 *   post:
 *     tags: [Storage]
 *     summary: Subir o reemplazar la imagen principal de un producto
 *     description: Si el producto ya tiene imagen, la elimina del storage antes de subir la nueva.
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Imagen subida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     path: { type: string }
 *                     signedUrl: { type: string }
 *       404:
 *         description: Producto no encontrado
 */
router.post(
  '/productos/:productId/imagen',
  uploadProductImage.single('image'),
  async (req, res, next) => {
    try {
      const { productId } = req.params;

      const { data: producto, error: productoError } = await supabaseAdmin
        .from('producto')
        .select('id_producto')
        .eq('id_producto', productId)
        .single();

      if (productoError || !producto) {
        return res.status(404).json({
          ok: false,
          message: 'Producto no encontrado',
        });
      }

      const { data: productoActual, error: productoActualError } = await supabaseAdmin
        .from('producto')
        .select('imagen')
        .eq('id_producto', productId)
        .single();

      if (productoActualError) {
        throw productoActualError;
      }

      if (productoActual?.imagen && productoActual.imagen.includes('/')) {
        const { error: removeError } = await supabaseAdmin.storage
          .from('productos')
          .remove([productoActual.imagen]);

        if (removeError) {
          throw removeError;
        }
      }

      const uploadedFile = await uploadToStorage({
        file: req.file,
        productId,
      });

      const { error: updateError } = await supabaseAdmin
        .from('producto')
        .update({
          imagen: uploadedFile.fullPath,
        })
        .eq('id_producto', productId);

      if (updateError) {
        throw updateError;
      }

      const signedUrl = await createSignedImageUrl(uploadedFile.fullPath);

      return res.status(201).json({
        ok: true,
        message: 'Imagen subida correctamente',
        data: {
          path: uploadedFile.fullPath,
          signedUrl,
        },
      });
    } catch (error) {
      return next(error);
    }
  },
);

/**
 * @swagger
 * /api/storage/productos/{productId}/imagen:
 *   delete:
 *     tags: [Storage]
 *     summary: Eliminar la imagen principal de un producto
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Imagen eliminada correctamente
 *       400:
 *         description: El producto no tiene imagen
 *       404:
 *         description: Producto no encontrado
 */
router.delete('/productos/:productId/imagen', async (req, res, next) => {
  try {
    const { productId } = req.params;

    const { data: producto, error } = await supabaseAdmin
      .from('producto')
      .select('imagen')
      .eq('id_producto', productId)
      .single();

    if (error || !producto) {
      return res.status(404).json({
        ok: false,
        message: 'Producto no encontrado',
      });
    }

    if (!producto.imagen) {
      return res.status(400).json({
        ok: false,
        message: 'El producto no tiene imagen',
      });
    }

    const { error: removeError } = await supabaseAdmin.storage
      .from('productos')
      .remove([producto.imagen]);

    if (removeError) {
      throw removeError;
    }

    const { error: updateError } = await supabaseAdmin
      .from('producto')
      .update({ imagen: null })
      .eq('id_producto', productId);

    if (updateError) {
      throw updateError;
    }

    return res.json({
      ok: true,
      message: 'Imagen eliminada correctamente',
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
