# Guia de contribucion

## Branches

Todas las ramas de trabajo se crean desde `development`.

Formato:

```text
FS-18-project-scaffolding
FS-19-admin-auth
FS-23-catalogo-principal
```

## Commits

Usamos Conventional Commits.

```text
feat: agregar endpoint de catalogo
fix: corregir validacion de precio
chore: actualizar dependencias
docs: actualizar arquitectura
```

Con scope opcional:

```text
feat(auth): separar auth admin y cliente
fix(catalogo): corregir redireccion al pedido
```

## Pull Requests

1. Crear branch desde `development`.
2. Hacer commits pequenos y coherentes.
3. Abrir PR hacia `development`.
4. Usar titulo con formato de Conventional Commits.
5. Esperar al menos una aprobacion.
6. Verificar CI y checks locales.

## Regla de documentacion

Si agregas o cambias cualquiera de estos elementos, debes actualizar `README.md` y la documentacion relevante en `docs/` dentro del mismo trabajo:

- rutas visibles
- variables de entorno
- contratos HTTP
- flujos publicos
- auth o permisos
- arquitectura relevante

## Antes de hacer push

Correr los 3 checks que ejecuta el CI:

```bash
npm run lint
npm run format:check
npm --prefix client run build
```

Si alguno falla, **no pushear**. Arreglarlo primero.

## Cuando el CI falla en el PR

Si los checks fallan despues de pushear, correr los mismos comandos en local para ver cual falla:

```bash
npm run lint
npm run format:check
npm --prefix client run build
```

Para arreglar:

```bash
# formato
npm run format
git add -A && git commit -m "style: fix prettier formatting"

# lint
npm run lint:fix
git add -A && git commit -m "fix: resolve lint errors"
```

Si es error de build, leer el log y corregir el archivo. Pushear y el CI corre de nuevo solo.

Siempre correr los 3 checks antes de pushear para no perder tiempo esperando al CI.
