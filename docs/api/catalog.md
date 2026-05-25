# API del catalogo publico

El catalogo publico vive bajo `/api/catalogo`.

## `GET /api/catalogo`

Lista productos visibles para el cliente.

### Query params soportados

- `limit`
- `offset`
- `search`
- `tipo`
- `tamano`
- `coloreado`
- `temporada`
- `personaje`
- `tipo_libro`
- `grado`
- `editorial`
- `tipo_didactico`
- `didactico`
- `termoformado`
- `molde`
- `pliegos`
- `mural`
- `exclude`

Notas:

- `limit` default: `12`
- `offset` default: `0`
- `exclude` sirve para omitir un producto, por ejemplo en relacionados
- los filtros booleanos de uso en foami esperan string `true`

### Respuesta

```json
{
  "data": [
    {
      "id_producto": 1,
      "nombre_producto": "Ariel",
      "tipo": "F",
      "detalle_inventario": "CH",
      "precio": 35,
      "stock": 4,
      "imagen_url": "https://...",
      "imagenes": [
        {
          "id": "principal-1",
          "url": "https://...",
          "alt": "Ariel"
        }
      ]
    }
  ],
  "pagination": {
    "total": 47,
    "limit": 12,
    "offset": 0,
    "hasMore": true
  }
}
```

## `GET /api/catalogo/:id`

Devuelve el detalle publico de un producto visible.

### Respuesta

```json
{
  "data": {
    "id_producto": 1,
    "nombre_producto": "Ariel",
    "tipo": "F",
    "descripcion": "Foami decorado",
    "precio": 35,
    "stock": 4,
    "imagen_url": "https://...",
    "imagenes": [],
    "subcategoria": {}
  }
}
```

Si el `id` no es valido, responde `400`. Si el producto no existe o esta oculto, responde `404`.

## `GET /api/catalogo/facetas`

Devuelve facetas disponibles para el tipo activo.

### Comportamiento

- si no hay tipo inferible, devuelve `{ "data": {} }`
- puede inferir tipo a partir de filtros
- solo devuelve valores de productos visibles

### Ejemplo de respuesta

```json
{
  "data": {
    "tamano": ["CH", "M", "G"],
    "coloreado": ["C", "A"],
    "temporada": ["Navidad", "Primavera"],
    "uso": ["didactico", "molde"]
  }
}
```

## Uso en frontend

- `publicApi` consume estas rutas sin token
- `/catalogo` usa listado y facetas
- `/catalogo/producto/:id` usa detalle
- `/catalogo/pedido` depende del carrito local y no llama al backend por ahora
