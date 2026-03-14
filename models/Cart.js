const mongoose = require("mongoose");

// Cada ítem del carrito referencia un producto y guarda
// la variante elegida (ej: "M", "45cm", "Única")
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    // Snapshot del nombre para mostrarlo aunque el producto cambie
    name: { type: String, required: true },
    img:  { type: String, required: true },
    price: { type: Number, required: true }, // precio al momento de agregar
    variant: { type: String, required: true, default: "Única" },
    qty: {
      type: Number,
      required: true,
      min: [1, "La cantidad mínima es 1"],
      default: 1,
    },
  },
  { _id: false } // los ítems no necesitan _id propio
);

// Clave compuesta para identificar producto+variante de forma única
cartItemSchema.virtual("key").get(function () {
  return `${this.product}-${this.variant}`;
});

const cartSchema = new mongoose.Schema(
  {
    // UUID generado en el frontend y enviado como header X-Cart-Id
    cartId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    items: [cartItemSchema],
    // El carrito expira después de N horas de inactividad (ver .env)
    expiresAt: {
      type: Date,
      default: () => {
        const hours = parseInt(process.env.CART_EXPIRY_HOURS || "72", 10);
        return new Date(Date.now() + hours * 60 * 60 * 1000);
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtuals: total de ítems y monto total
cartSchema.virtual("totalItems").get(function () {
  return this.items.reduce((sum, i) => sum + i.qty, 0);
});

cartSchema.virtual("totalAmount").get(function () {
  return this.items.reduce((sum, i) => sum + i.price * i.qty, 0);
});

// TTL index: MongoDB elimina el documento cuando expiresAt llega
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Renueva la expiración cada vez que el carrito se modifica
cartSchema.pre("save", function (next) {
  const hours = parseInt(process.env.CART_EXPIRY_HOURS || "72", 10);
  this.expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  next();
});

module.exports = mongoose.model("Cart", cartSchema);
