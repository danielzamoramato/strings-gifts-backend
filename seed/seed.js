/**
 * seed.js — Pobla la base de datos con los 24 productos del frontend
 * Uso: npm run seed
 */
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const Product  = require("../models/Product");

const PRODUCTS = [
  // ── PULSERAS ──────────────────────────────────────────────────────────────
  {
    category: "pulseras",
    name:     "Pulsera Perlas Nude",
    desc:     "Perlas naturales 6mm con cierre de plata 925",
    price:    580,
    stock:    12,
    variants: ["S", "M", "L"],
    img:      "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&q=80",
    esNuevo:    true,
  },
  {
    category: "pulseras",
    name:     "Pulsera Cristal Aurora",
    desc:     "Cristales facetados efecto arcoíris",
    price:    720,
    stock:    3,
    variants: ["S", "M", "L"],
    img:      "https://images.unsplash.com/photo-1573408301185-9519f94f4a2a?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "pulseras",
    name:     "Pulsera Macramé Boho",
    desc:     "Hilo encerado trenzado con dije de luna",
    price:    450,
    stock:    20,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "pulseras",
    name:     "Cadena Dorada 18k",
    desc:     "Acero inoxidable chapado en oro 18k",
    price:    890,
    stock:    5,
    variants: ["S", "M", "L"],
    img:      "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "pulseras",
    name:     "Pulsera Corazón",
    desc:     "Dijes de corazón con perlas semilla",
    price:    650,
    stock:    0,
    variants: ["S", "M"],
    img:      "https://images.unsplash.com/photo-1631982690223-8aa69d7353d3?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "pulseras",
    name:     "Pulsera Tropicana",
    desc:     "Colores vibrantes con cuentas acrílicas",
    price:    490,
    stock:    8,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1576022162879-d4b4c6b27d63?w=600&q=80",
    esNuevo:    true,
  },

  // ── COLLARES ──────────────────────────────────────────────────────────────
  {
    category: "collares",
    name:     "Collar Perlas Clásico",
    desc:     "Collar de perlas 6mm sin dijes, elegante",
    price:    600,
    stock:    15,
    variants: ["40cm", "45cm", "50cm"],
    img:      "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "collares",
    name:     "Collar Marinero",
    desc:     "Cierre marinero con dije variable 4-8mm",
    price:    720,
    stock:    10,
    variants: ["40cm", "45cm"],
    img:      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "collares",
    name:     "Choker Delicado",
    desc:     "Cadena fina con dije de Strings Gifts dorada",
    price:    550,
    stock:    18,
    variants: ["35cm", "38cm"],
    img:      "https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&q=80",
    esNuevo:    true,
  },
  {
    category: "collares",
    name:     "Set Layering x3",
    desc:     "Set de 3 collares para combinar a tu gusto",
    price:    1100,
    stock:    4,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "collares",
    name:     "Gargantilla Rígida",
    desc:     "Acero dorado con textura martillada",
    price:    850,
    stock:    7,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1573408301185-9519f94f4a2a?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "collares",
    name:     "Collar Estrellas",
    desc:     "Dijes de estrella con circones",
    price:    680,
    stock:    0,
    variants: ["42cm", "45cm"],
    img:      "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&q=80",
    esNuevo:    false,
  },

  // ── ARETES ────────────────────────────────────────────────────────────────
  {
    category: "aretes",
    name:     "Perla Clásica",
    desc:     "Perla 8mm con gancho hipoalergénico",
    price:    380,
    stock:    25,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1561828995-aa79a2db86dd?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "aretes",
    name:     "Aro Cristal",
    desc:     "Aros medianos con cristales colgantes",
    price:    520,
    stock:    14,
    variants: ["Pequeño", "Mediano", "Grande"],
    img:      "https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&q=80",
    esNuevo:    true,
  },
  {
    category: "aretes",
    name:     "Strings Gifts Esmaltada",
    desc:     "Esmalte de colores con baño de oro",
    price:    460,
    stock:    9,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1573408301185-9519f94f4a2a?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "aretes",
    name:     "Huggie Flores Resina",
    desc:     "Huggie con flores artesanales de resina",
    price:    680,
    stock:    7,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1618085219724-c59ba48e08cd?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "aretes",
    name:     "Lágrima Dorada",
    desc:     "Gota asimétrica chapada en oro 18k",
    price:    590,
    stock:    11,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1588444837495-c6cfeb53f32d?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "aretes",
    name:     "Aretes Boho Flecos",
    desc:     "Macramé con cuentas de madera natural",
    price:    430,
    stock:    0,
    variants: ["Única"],
    img:      "https://images.unsplash.com/photo-1561828995-aa79a2db86dd?w=600&q=80",
    esNuevo:    false,
  },

  // ── TOBILLERAS ────────────────────────────────────────────────────────────
  {
    category: "tobilleras",
    name:     "Estrella de Mar",
    desc:     "Cadena fina con dije de estrella de mar",
    price:    420,
    stock:    16,
    variants: ["22cm", "24cm", "26cm"],
    img:      "https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=600&q=80",
    esNuevo:    true,
  },
  {
    category: "tobilleras",
    name:     "Perlas de Playa",
    desc:     "Perlas semilla con conchas naturales",
    price:    500,
    stock:    11,
    variants: ["22cm", "24cm"],
    img:      "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "tobilleras",
    name:     "Macramé Marina",
    desc:     "Hilo encerado ajustable con concha nácar",
    price:    380,
    stock:    22,
    variants: ["Ajustable"],
    img:      "https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "tobilleras",
    name:     "Cadena Plata 925",
    desc:     "Plata de ley con dije de luna y estrella",
    price:    620,
    stock:    6,
    variants: ["22cm", "24cm", "26cm"],
    img:      "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "tobilleras",
    name:     "Tobillera Colorida",
    desc:     "Hilo multicolor trenzado, ideal verano",
    price:    350,
    stock:    30,
    variants: ["Ajustable"],
    img:      "https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=600&q=80",
    esNuevo:    false,
  },
  {
    category: "tobilleras",
    name:     "Flor Dorada",
    desc:     "Dije floral con baño de oro y perla",
    price:    480,
    stock:    0,
    variants: ["22cm", "24cm"],
    img:      "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?w=600&q=80",
    esNuevo:    false,
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Conectado a MongoDB");

    await Product.deleteMany({});
    console.log("🗑  Colección de productos limpiada");

    const inserted = await Product.insertMany(PRODUCTS);
    console.log(`🌱 ${inserted.length} productos insertados:`);

    const byCategory = PRODUCTS.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1;
      return acc;
    }, {});
    Object.entries(byCategory).forEach(([cat, count]) =>
      console.log(`   • ${cat}: ${count} productos`)
    );

    console.log("\n🎉 Seed completado con éxito");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error en seed:", err.message);
    process.exit(1);
  }
};

seed();
