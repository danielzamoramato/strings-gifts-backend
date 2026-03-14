const express = require("express");
const router  = express.Router();
const Product = require("../models/Product");

// ─── GET /api/products ──────────────────────────────────────────────────────
// Parámetros opcionales:
//   ?category=pulseras|collares|aretes|tobilleras
//   ?q=término_de_búsqueda
//   ?page=1&limit=20
router.get("/", async (req, res, next) => {
  try {
    const { category, q, page = 1, limit = 24 } = req.query;

    const filter = { active: true };

    // Filtro por categoría (coincide con las tabs del frontend)
    if (category) {
      const valid = ["pulseras", "collares", "aretes", "tobilleras"];
      if (!valid.includes(category.toLowerCase())) {
        return res.status(400).json({ ok: false, message: "Categoría inválida" });
      }
      filter.category = category.toLowerCase();
    }

    // Búsqueda de texto completo (usa el índice { name: "text", desc: "text" })
    if (q && q.trim()) {
      filter.$text = { $search: q.trim() };
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .sort(q ? { score: { $meta: "textScore" } } : { createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .select("-__v");

    res.json({
      ok: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: products,
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/products/categories ───────────────────────────────────────────
// Devuelve el conteo de productos activos por categoría
// (útil para los badges de las tabs del frontend)
router.get("/categories", async (_req, res, next) => {
  try {
    const counts = await Product.aggregate([
      { $match: { active: true } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Asegura que las 4 categorías siempre aparezcan
    const all = ["pulseras", "collares", "aretes", "tobilleras"];
    const result = all.map((cat) => ({
      category: cat,
      count: counts.find((c) => c._id === cat)?.count || 0,
    }));

    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/products/:id ───────────────────────────────────────────────────
router.get("/:id", async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      active: true,
    }).select("-__v");

    if (!product) {
      return res.status(404).json({ ok: false, message: "Producto no encontrado" });
    }

    res.json({ ok: true, data: product });
  } catch (err) {
    // ID con formato inválido (CastError)
    if (err.name === "CastError") {
      return res.status(400).json({ ok: false, message: "ID de producto inválido" });
    }
    next(err);
  }
});

module.exports = router;
