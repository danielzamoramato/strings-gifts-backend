const express = require("express");
const router  = express.Router();
const Order   = require("../models/Order");
const Product = require("../models/Product");

// ─── POST /api/orders ────────────────────────────────────────────────────────
// Body: {
//   customer: { name, email, phone?, address?, city? },
//   items: [{ productId, name, img, variant, price, qty }],
//   notes?,
//   shipping?
// }
router.post("/", async (req, res, next) => {
  try {
    const { customer, items, notes, shipping = 0 } = req.body;

    // Validaciones del comprador
    if (!customer?.name || !customer?.email) {
      return res.status(400).json({ ok: false, message: "Nombre y email son obligatorios" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      return res.status(400).json({ ok: false, message: "Email inválido" });
    }

    // Validación de items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ ok: false, message: "El carrito está vacío" });
    }

    // Verifica stock en tiempo real
    const stockErrors = [];
    for (const item of items) {
      const product = await Product.findById(item.productId).select("name stock active");
      if (!product || !product.active) {
        stockErrors.push(`"${item.name}" ya no está disponible`);
        continue;
      }
      if (product.stock < item.qty) {
        stockErrors.push(
          `"${item.name}": stock insuficiente (disponible: ${product.stock}, pedido: ${item.qty})`
        );
      }
    }
    if (stockErrors.length > 0) {
      return res.status(409).json({ ok: false, message: "Problema de stock", errors: stockErrors });
    }

    // Calcula totales usando los precios del frontend (snapshot al momento de agregar)
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const total    = subtotal + Number(shipping);

    // Crea la orden
    const order = await Order.create({
      customer: {
        name:    customer.name.trim(),
        email:   customer.email.toLowerCase().trim(),
        phone:   customer.phone?.trim(),
        address: customer.address?.trim(),
        city:    customer.city?.trim(),
      },
      items: items.map((i) => ({
        product: i.productId,
        name:    i.name,
        img:     i.img,
        price:   i.price,
        variant: i.variant,
        qty:     i.qty,
      })),
      subtotal,
      shipping: Number(shipping),
      total,
      notes: notes?.trim(),
    });

    // Descuenta stock (operación atómica con $inc)
    await Promise.all(
      items.map((item) =>
        Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.qty } })
      )
    );

    res.status(201).json({
      ok: true,
      message: "¡Pedido creado con éxito!",
      data: {
        orderNumber: order.orderNumber,
        orderId:     order._id,
        status:      order.status,
        total:       order.total,
        customer:    order.customer.name,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/orders/:orderNumber ────────────────────────────────────────────
router.get("/:orderNumber", async (req, res, next) => {
  try {
    const order = await Order.findOne({
      orderNumber: req.params.orderNumber.toUpperCase(),
    }).select("-__v -cartId");

    if (!order) {
      return res.status(404).json({ ok: false, message: "Orden no encontrada" });
    }

    res.json({ ok: true, data: order });
  } catch (err) {
    next(err);
  }
});

// ─── PATCH /api/orders/:orderNumber/status ───────────────────────────────────
router.patch("/:orderNumber/status", async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validStatuses = ["pendiente","confirmado","en_preparacion","enviado","entregado","cancelado"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        ok: false,
        message: `Estado inválido. Opciones: ${validStatuses.join(", ")}`,
      });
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

module.exports = router;