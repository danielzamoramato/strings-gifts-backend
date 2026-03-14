const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name:    { type: String, required: true },
    img:     { type: String, required: true },
    price:   { type: Number, required: true }, // precio al momento de compra
    variant: { type: String, required: true },
    qty:     { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    // Número legible para el cliente: ej. MAR-00042
    orderNumber: {
      type: String,
      unique: true,
    },
    // Datos del comprador
    customer: {
      name:    { type: String, required: [true, "El nombre es obligatorio"], trim: true },
      email:   { type: String, required: [true, "El email es obligatorio"], lowercase: true, trim: true },
      phone:   { type: String, trim: true },
      address: { type: String, trim: true },
      city:    { type: String, trim: true },
    },
    items: [orderItemSchema],
    // Estado del pedido — flujo básico para emprendimiento
    status: {
      type: String,
      enum: ["pendiente", "confirmado", "en_preparacion", "enviado", "entregado", "cancelado"],
      default: "pendiente",
    },
    // Historial de cambios de estado
    statusHistory: [
      {
        status:    String,
        changedAt: { type: Date, default: Date.now },
        note:      String,
      },
    ],
    // Totales
    subtotal: { type: Number, required: true },
    shipping: { type: Number, default: 0 },
    total:    { type: Number, required: true },
    // Referencia al carrito de origen (para trazabilidad)
    cartId: { type: String },
    // Nota del comprador (campo libre en el checkout)
    notes: { type: String, trim: true, maxlength: 500 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

// Genera el número de orden antes de guardar
orderSchema.pre("save", async function (next) {
  if (this.isNew) {
    const count = await mongoose.model("Order").countDocuments();
    this.orderNumber = `MAR-${String(count + 1).padStart(5, "0")}`;
    // Registra el estado inicial
    this.statusHistory.push({ status: this.status, note: "Pedido creado" });
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
