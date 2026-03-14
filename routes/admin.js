const express      = require("express");
const router       = express.Router();
const bcrypt       = require("bcryptjs");
const jwt          = require("jsonwebtoken");
const Product      = require("../models/Product");
const Order        = require("../models/Order");
const requireAdmin = require("../middleware/requireAdmin");

// ─── POST /api/admin/login ───────────────────────────────────────────────────
// Body: { username, password }
router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ ok: false, message: "Usuario y contrasena requeridos" });
    }

    if (username !== process.env.ADMIN_USER) {
      return res.status(401).json({ ok: false, message: "Credenciales incorrectas" });
    }

    const valid = await bcrypt.compare(password, process.env.ADMIN_PASS);
    if (!valid) {
      return res.status(401).json({ ok: false, message: "Credenciales incorrectas" });
    }

    const token = jwt.sign(
      { username, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({ ok: true, token, expiresIn: "8h" });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  PRODUCTOS — todas las rutas protegidas
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/admin/products — lista todos (incluyendo inactivos)
router.get("/products", requireAdmin, async (req, res, next) => {
  try {
    const { category, active } = req.query;
    const filter = {};

    if (category) filter.category = category;
    // Si no se pasa ?active=false explícitamente, mostrar todos
    // (incluye productos con active:undefined creados sin el campo)
    if (active === "false") filter.active = false;
    else if (active === "true") filter.active = true;

    const products = await Product.find(filter)
      .sort({ category: 1, createdAt: -1 })
      .select("-__v");

    res.json({ ok: true, total: products.length, data: products });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/products — crear producto nuevo
router.post("/products", requireAdmin, async (req, res, next) => {
  try {
    const { name, desc, price, stock, category, variants, img, esNuevo } = req.body;

    const product = await Product.create({
      name, desc, price, stock, category,
      variants: variants || ["Unica"],
      img,
      esNuevo: esNuevo || false,
    });

    res.status(201).json({ ok: true, data: product });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/products/:id — editar producto
router.put("/products/:id", requireAdmin, async (req, res, next) => {
  try {
    const { name, desc, price, stock, category, variants, img, esNuevo, active } = req.body;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { name, desc, price, stock, category, variants, img, esNuevo, active },
      { new: true, runValidators: true }
    ).select("-__v");

    if (!product) {
      return res.status(404).json({ ok: false, message: "Producto no encontrado" });
    }

    res.json({ ok: true, data: product });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ ok: false, message: "ID invalido" });
    }
    next(err);
  }
});

// PATCH /api/admin/products/:id/stock — actualizar solo el stock
router.patch("/products/:id/stock", requireAdmin, async (req, res, next) => {
  try {
    const { stock } = req.body;

    if (stock === undefined || stock < 0) {
      return res.status(400).json({ ok: false, message: "Stock invalido" });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { stock },
      { new: true }
    ).select("_id name stock category");

    if (!product) {
      return res.status(404).json({ ok: false, message: "Producto no encontrado" });
    }

    res.json({ ok: true, data: product });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/products/:id — soft delete (active: false)
router.delete("/products/:id", requireAdmin, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { active: false },
      { new: true }
    ).select("_id name active");

    if (!product) {
      return res.status(404).json({ ok: false, message: "Producto no encontrado" });
    }

    res.json({ ok: true, message: "Producto desactivado", data: product });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  ORDENES
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/admin/orders — lista todas las ordenes
// ?status=pendiente|confirmado|enviado|entregado|cancelado
// ?page=1&limit=20
router.get("/orders", requireAdmin, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const total  = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .select("-__v -statusHistory");

    // Resumen de estados para el dashboard
    const summary = await Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$total" } } },
    ]);

    res.json({
      ok: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      summary,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders/:orderNumber — detalle completo de una orden
router.get("/orders/:orderNumber", requireAdmin, async (req, res, next) => {
  try {
    const order = await Order.findOne({
      orderNumber: req.params.orderNumber.toUpperCase(),
    }).select("-__v");

    if (!order) {
      return res.status(404).json({ ok: false, message: "Orden no encontrada" });
    }

    res.json({ ok: true, data: order });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/orders/:orderNumber/status — cambiar estado
router.patch("/orders/:orderNumber/status", requireAdmin, async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const valid = ["pendiente","confirmado","en_preparacion","enviado","entregado","cancelado"];

    if (!valid.includes(status)) {
      return res.status(400).json({ ok: false, message: `Estado invalido. Opciones: ${valid.join(", ")}` });
    }

    const order = await Order.findOne({ orderNumber: req.params.orderNumber.toUpperCase() });
    if (!order) return res.status(404).json({ ok: false, message: "Orden no encontrada" });

    order.status = status;
    order.statusHistory.push({ status, note: note?.trim() || "" });
    await order.save();

    res.json({ ok: true, data: { orderNumber: order.orderNumber, status: order.status } });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/dashboard — metricas generales
router.get("/dashboard", requireAdmin, async (req, res, next) => {
  try {
    const [
      totalProducts,
      outOfStock,
      lowStock,
      totalOrders,
      ordersByStatus,
      recentOrders,
      revenue,
    ] = await Promise.all([
      Product.countDocuments({ active: true }),
      Product.countDocuments({ active: true, stock: 0 }),
      Product.countDocuments({ active: true, stock: { $gt: 0, $lte: 4 } }),
      Order.countDocuments(),
      Order.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(5).select("orderNumber customer.name total status createdAt"),
      Order.aggregate([
        { $match: { status: { $ne: "cancelado" } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
    ]);

    res.json({
      ok: true,
      data: {
        products: { total: totalProducts, outOfStock, lowStock },
        orders: {
          total: totalOrders,
          byStatus: ordersByStatus,
          recent: recentOrders,
          revenue: revenue[0]?.total || 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;