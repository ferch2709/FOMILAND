const path = require('path');
const crypto = require('crypto');
const { supabaseAdmin } = require('../config/supabase');

const BUCKET = 'productos';
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_GALLERY_IMAGES = 5;

// Reune reglas de archivos del catalogo para no duplicarlas en rutas o controladores.
function validateImage(file) {
  if (!file) {
    throw new Error('No se recibió ningún archivo');
  }

  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw new Error('Tipo de archivo no permitido');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('El archivo excede el tamaño permitido');
  }
}

function getExtension(file) {
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (ext) return ext;

  if (file.mimetype === 'image/png') return '.png';
  if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') return '.jpg';
  if (file.mimetype === 'image/webp') return '.webp';

  return '';
}

async function uploadProductImage({ file, productId }) {
  validateImage(file);

  const ext = getExtension(file);
  const fileName = `${crypto.randomUUID()}${ext}`;
  const filePath = `${productId}/${fileName}`;

  const { data, error } = await supabaseAdmin.storage.from(BUCKET).upload(filePath, file.buffer, {
    contentType: file.mimetype,
    upsert: false,
  });

  if (error) {
    throw error;
  }

  return {
    path: data.path,
    fullPath: filePath,
  };
}

async function deleteProductImage(filePath) {
  if (!filePath) {
    return;
  }

  const { error } = await supabaseAdmin.storage.from(BUCKET).remove([filePath]);

  if (error) {
    throw error;
  }
}

async function deleteProductImages(filePaths) {
  if (!Array.isArray(filePaths) || filePaths.length === 0) {
    return;
  }

  const validPaths = filePaths.filter(Boolean);
  if (validPaths.length === 0) return;

  const { error } = await supabaseAdmin.storage.from(BUCKET).remove(validPaths);
  if (error) {
    throw error;
  }
}

async function createSignedImageUrl(filePath, expiresIn = 3600) {
  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(filePath, expiresIn);

  if (error) {
    throw error;
  }

  return data.signedUrl;
}

module.exports = {
  uploadProductImage,
  deleteProductImage,
  deleteProductImages,
  createSignedImageUrl,
  MAX_GALLERY_IMAGES,
};
