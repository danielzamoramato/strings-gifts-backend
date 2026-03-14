const errorHandler = (err, req, res, _next) => {
  // Log en desarrollo
  if (process.env.NODE_ENV !== "production") {
    console.error("❌", err.stack || err.message);
  }

  // Error de validación de Mongoose
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ ok: false, message: "Error de validación", errors: messages });
  }

  // Clave duplicada en MongoDB (ej. cartId repetido)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "campo";
    return res.status(409).json({ ok: false, message: `Valor duplicado en: ${field}` });
  }

  // ID inválido de Mongoose
  if (err.name === "CastError") {
    return res.status(400).json({ ok: false, message: "ID inválido" });
  }

  // Error genérico
  const status  = err.statusCode || err.status || 500;
  const message = status === 500 ? "Error interno del servidor" : err.message;
  res.status(status).json({ ok: false, message });
};

module.exports = errorHandler;
