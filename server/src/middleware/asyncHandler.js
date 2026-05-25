// Wrapper para rutas async — evita repetir try/catch en cada handler
// Uso: router.get('/', asyncHandler(async (req, res) => { ... }))

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
