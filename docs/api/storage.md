# Storage de imagenes de productos

Las imagenes de producto se almacenan en Supabase Storage bajo el bucket `productos`.

## Resumen

- bucket: `productos`
- una imagen principal por producto
- el backend usa `service role` para subir, reemplazar y borrar archivos
- el flujo de storage es admin-only

## Endpoints

### `POST /api/storage/productos/:productId/imagen`

Sube o reemplaza la imagen de un producto.

- requiere auth admin
- espera multipart con campo `image`

Respuesta:

```json
{
  "ok": true,
  "message": "Imagen subida correctamente",
  "data": {
    "path": "12/archivo.webp",
    "signedUrl": "https://..."
  }
}
```

### `DELETE /api/storage/productos/:productId/imagen`

Elimina la imagen actual del producto.

- requiere auth admin

## Lectura desde producto

- el inventario y el catalogo devuelven `imagen_url` al consultar productos
- esa URL se deriva en backend a partir del path almacenado en `producto.imagen`
- el frontend no habla directo con Storage
