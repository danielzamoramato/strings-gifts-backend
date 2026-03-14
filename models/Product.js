const mongoose = require("mongoose");

// Coincide exactamente con las 4 secciones del frontend
const VALID_CATEGORIES = ["pulseras", "collares", "aretes", "tobilleras"];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre del producto es obligatorio"],
      trim: true,
      maxlength: [120, "El nombre no puede superar 120 caracteres"],
    },
    desc: {
      type: String,
      required: [true, "La descripción es obligatoria"],
      trim: true,
      maxlength: [300, "La descripción no puede superar 300 caracteres"],
    },
    price: {
      type: Number,
      required: [true, "El precio es obligatorio"],
      min: [0, "El precio no puede ser negativo"],
    },
    // Stock total del producto. Las variantes no tienen stock independiente
    // (simplificación para emprendimiento pequeño)
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "El stock no puede ser negativo"],
    },
    // Categoría: una de las 4 secciones del catálogo
    category: {
      type: String,
      required: [true, "La categoría es obligatoria"],
      enum: {
        values: VALID_CATEGORIES,
        message: `La categoría debe ser una de: ${VALID_CATEGORIES.join(", ")}`,
      },
      lowercase: true,
    },
    // Variantes de talla/largo, ej: ["S","M","L"] o ["40cm","45cm"]
    variants: {
      type: [String],
      default: ["Única"],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "Debe haber al menos una variante",
      },
    },
    // URL de imagen (Unsplash, Cloudinary, etc.)
    img: {
      type: String,
      required: [true, "La URL de imagen es obligatoria"],
      trim: true,
    },
    // Badge "New" visible en la card del frontend
    esNuevo: {
      type: Boolean,
      default: false,
    },
    // Soft delete: el producto no se elimina físicamente
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // crea createdAt y updatedAt automáticamente
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: estado de disponibilidad derivado del stock
productSchema.virtual("availability").get(function () {
  if (this.stock === 0) return "agotado";
  if (this.stock <= 4) return "últimas";
  return "disponible";
});

// Índices para búsqueda rápida
productSchema.index({ category: 1, active: 1 });
productSchema.index({ name: "text", desc: "text" }); // búsqueda de texto completo

module.exports = mongoose.model("Product", productSchema);
