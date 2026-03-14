require("dotenv").config();
const express    = require("express");
const cors       = require("cors");
const helmet     = require("helmet");
const rateLimit  = require("express-rate-limit");
const connectDB  = require("./config/db");
const errorHandler = require("./middleware/errorHandler");

// ── Rutas ──────────────────────────────────────────────────────────────────
const productRoutes = require("./routes/products");
const cartRoutes    = require("./routes/cart");
const orderRoutes   = require("./routes/orders");
const adminRoutes   = require("./routes/admin");

// ── Init ───────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 4000;

// Conecta a MongoDB
connectDB();

// ── Seguridad ──────────────────────────────────────────────────────────────
app.use(helmet());

// CORS: solo permite el origen del frontend React
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "X-Cart-Id", "Authorization"],
}));

// Rate limiting general (100 req / 15 min por IP)
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: "Demasiadas solicitudes, intenta más tarde" },
}));

// Rate limiting estricto para creación de órdenes (10 / 15 min)
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { ok: false, message: "Límite de órdenes alcanzado, intenta en 15 minutos" },
});

// ── Body parser ────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10kb" }));

// ── Health check ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    ok:      true,
    service: "Accesorios Strings Gifts API",
    env:     process.env.NODE_ENV || "development",
    time:    new Date().toISOString(),
  });
});

// ── Rutas de la API ────────────────────────────────────────────────────────
app.use("/api/products", productRoutes);
app.use("/api/cart",     cartRoutes);
app.use("/api/orders",   orderLimiter, orderRoutes);
app.use("/api/admin",    adminRoutes);

// ── 404 ────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ ok: false, message: "Ruta no encontrada" });
});

// ── Error handler global ───────────────────────────────────────────────────
app.use(errorHandler);

// ── Arrancar servidor ──────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n Accesorios Strings Gifts API corriendo en http://localhost:${PORT}`);
  console.log(`   Ambiente: ${process.env.NODE_ENV || "development"}`);
  console.log(`   Frontend permitido: ${process.env.CLIENT_URL || "http://localhost:5173"}\n`);
});

// Manejo de errores no capturados
process.on("unhandledRejection", (err) => {
  console.error("❌ UnhandledRejection:", err.message);
  process.exit(1);
});