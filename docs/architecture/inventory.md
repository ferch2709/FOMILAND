# Inventario

Este documento cubre el comportamiento actual del inventario admin dentro de un sistema que tambien tiene catalogo publico.

## Contexto

- el inventario vive bajo `/admin/*`
- el auth admin usa `AdminAuthProvider` en frontend
- el backend expone perfil admin en `GET /api/admin/auth/me`
- las rutas de inventario y storage quedan protegidas por `requireAdminAuth`

## Listado de inventario

### API

`GET /api/productos` devuelve:

```json
{
  "data": [
    {
      "id_producto": 1,
      "nombre_producto": "Ariel",
      "tipo": "F",
      "detalle_inventario": "CH",
      "imagen_url": "..."
    }
  ],
  "pagination": {
    "total": 47,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

- el listado se ordena por `nombre_producto` ascendente
- la pagina usa tamano `20`
- al cambiar busqueda o filtro por tipo, la UI vuelve a la primera pagina

### Columna `Detalle`

- Foami: usa `tamano`
- Libro: usa `tipo_libro`
- Didactico: usa `tipo_didactico`
- Mandil: no muestra detalle

El backend devuelve `detalle_inventario` y el frontend lo traduce cuando aplica.

## Formulario de producto

### Tipo de producto

El campo `Tipo de producto` usa selector visual de seleccion unica.

Valores posibles:

- `F`
- `L`
- `D`
- `M`

En editar, el selector se muestra deshabilitado.

### Campos controlados de Foami

`Temporada` y `Personaje` usan `Select`, no texto libre.

Si al editar llega un valor legacy fuera del catalogo actual, el frontend:

- lo agrega temporalmente como opcion
- lo deja seleccionado
- lo conserva si el usuario no lo cambia

## Persistencia

- crear y editar producto depende de RPCs SQL
- la imagen es complementaria; el producto puede existir aunque falle el upload
- visibilidad se resuelve con `PATCH /api/productos/:id/visibility`

## Relacion con el catalogo publico

- `producto.oculto = false` es lo que habilita presencia en `/api/catalogo`
- inventario y catalogo comparten `product.service.js`
- un cambio en la forma publica del producto puede impactar listado, detalle y checkout
