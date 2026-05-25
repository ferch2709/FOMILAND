// Error handler middleware — formato API-01
// Todas las respuestas de error siguen: { error: { code, message, details? } }

function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Internal server error';

  process.stderr.write(`${err.stack || message}\n`);

  const response = {
    error: {
      code,
      message,
    },
  };

  if (err.details) {
    response.error.details = err.details;
  }

  res.status(status).json(response);
}

module.exports = errorHandler;
