const express = require("express");
const router  = express.Router();
const Cart    = require("../models/Cart");
const Product = require("../models/Product");

// ─── Middleware: extrae cartId del header X-Cart-Id ─────────────────────────
// El frontend genera un UUID v4 en el primer render y lo guarda en localStorage.
// Lo envía en cada request como header.
const requireCartId = (req, res, next) => {
  const cartId = req.headers["x-cart-id"];
  if (!cartId || typeof cartId !== "string" || cartId.trim() === "") {
    return res.status(400).json({ ok: false, message: "Header X-Cart-Id requerido" });
  }
  req.cartId = cartId.trim();
  next();
};

// Helper: busca o crea el carrito por cartId
const findOrCreateCart = async (cartId) => {
  let cart = await Cart.findOne({ cartId });
  if (!cart) cart = await Cart.create({ cartId, items: [] });
  return cart;
};

// ─── GET /api/cart ───────────────────────────────────────────────────────────
// Devuelve el carrito completo del usuario (por cartId del header)
router.get("/", requireCartId, async (req, res, next) => {
  try {
    const cart = await findOrCreateCart(req.cartId);
    res.json({ ok: true, data: serializeCart(cart) });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/cart/items ────────────────────────────────────────────────────
// Agrega un ítem al carrito o incrementa su cantidad si ya existe.
// Body: { productId, variant, qty? }
router.post("/items", requireCartId, async (req, res, next) => {
  try {
    const { productId, variant, qty = 1 } = req.body;

    if (!productId || !variant) {
      return res.status(400).json({ ok: false, message: "productId y variant son requeridos" });
    }
    if (qty < 1 || !Number.isInteger(qty)) {
      return res.status(400).json({ ok: false, message: "qty debe ser un entero mayor a 0" });
    }

    // Validar que el producto existe y está disponible
    const product = await Product.findOne({ _id: productId, active: true });
    if (!product) {
      return res.status(404).json({ ok: false, message: "Producto no encontrado" });
    }
    if (product.stock === 0) {
      return res.status(409).json({ ok: false, message: "Producto agotado" });
    }
    if (!product.variants.includes(variant)) {
      return res.status(400).json({
        ok: false,
        message: `Variante inválida. Opciones: ${product.variants.join(", ")}`,
      });
    }

    const cart = await findOrCreateCart(req.cartId);

    // Busca ítem existente por productId + variant
    const existing = cart.items.find(
      (i) => i.product.toString() === productId && i.variant === variant
    );

    if (existing) {
      // Verifica que no supere el stock disponible
      const newQty = existing.qty + qty;
      if (newQty > product.stock) {
        return res.status(409).json({
          ok: false,
          message: `Stock insuficiente. Disponible: ${product.stock}`,
        });
      }
      existing.qty = newQty;
    } else {
      if (qty > product.stock) {
        return res.status(409).json({
          ok: false,
          message: `Stock insuficiente. Disponible: ${product.stock}`,
        });
      }
      cart.items.push({
        product: product._id,
        name:    product.name,
        img:     product.img,
        price:   product.price, // snapshot del precio actual
        variant,
        qty,
      });
    }

    await cart.save();
    res.status(200).json({ ok: true, data: serializeCart(cart) });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ ok: false, message: "ID de producto inválido" });
    }
    next(err);
  }
});

// ─── PUT /api/cart/items ─────────────────────────────────────────────────────
// Actualiza la cantidad de un ítem. qty: 0 = eliminar el ítem.
// Body: { productId, variant, qty }
router.put("/items", requireCartId, async (req, res, next) => {
  try {
    const { productId, variant, qty } = req.body;

    if (!productId || !variant || qty === undefined) {
      return res.status(400).json({ ok: false, message: "productId, variant y qty son requeridos" });
    }
    if (qty < 0 || !Number.isInteger(qty)) {
      return res.status(400).json({ ok: false, message: "qty debe ser un entero >= 0" });
    }

    const cart = await Cart.findOne({ cartId: req.cartId });
    if (!cart) return res.status(404).json({ ok: false, message: "Carrito no encontrado" });

    const idx = cart.items.findIndex(
      (i) => i.product.toString() === productId && i.variant === variant
    );
    if (idx === -1) {
      return res.status(404).json({ ok: false, message: "Ítem no encontrado en el carrito" });
    }

    if (qty === 0) {
      // Elimina el ítem
      cart.items.splice(idx, 1);
    } else {
      // Valida contra stock disponible
      const product = await Product.findById(productId).select("stock");
      if (product && qty > product.stock) {
        return res.status(409).json({
          ok: false,
          message: `Stock insuficiente. Disponible: ${product.stock}`,
        });
      }
      cart.items[idx].qty = qty;
    }

    await cart.save();
    res.json({ ok: true, data: serializeCart(cart) });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/cart/items ──────────────────────────────────────────────────
// Elimina un ítem específico del carrito.
// Body: { productId, variant }
router.delete("/items", requireCartId, async (req, res, next) => {
  try {
    const { productId, variant } = req.body;

    if (!productId || !variant) {
      return res.status(400).json({ ok: false, message: "productId y variant son requeridos" });
    }

    const cart = await Cart.findOne({ cartId: req.cartId });
    if (!cart) return res.status(404).json({ ok: false, message: "Carrito no encontrado" });

    const before = cart.items.length;
    cart.items = cart.items.filter(
      (i) => !(i.product.toString() === productId && i.variant === variant)
    );

    if (cart.items.length === before) {
      return res.status(404).json({ ok: false, message: "Ítem no encontrado en el carrito" });
    }

    await cart.save();
    res.json({ ok: true, data: serializeCart(cart) });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/cart ────────────────────────────────────────────────────────
// Vacía el carrito completo (mantiene el documento, solo limpia items)
router.delete("/", requireCartId, async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ cartId: req.cartId });
    if (!cart) return res.status(404).json({ ok: false, message: "Carrito no encontrado" });

    cart.items = [];
    await cart.save();
    res.json({ ok: true, data: serializeCart(cart) });
  } catch (err) {
    next(err);
  }
});

// ─── Helper: serializa el carrito para el frontend ───────────────────────────
function serializeCart(cart) {
  return {
    cartId:      cart.cartId,
    items:       cart.items.map((i) => ({
      productId: i.product,
      name:      i.name,
      img:       i.img,
      price:     i.price,
      variant:   i.variant,
      qty:       i.qty,
      subtotal:  i.price * i.qty,
      // key usado en el frontend para identificar producto+variante
      key:       `${i.product}-${i.variant}`,
    })),
    totalItems:  cart.totalItems,
    totalAmount: cart.totalAmount,
    expiresAt:   cart.expiresAt,
  };
}

module.exports = router;
