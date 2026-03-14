# Accesorios Strings Gifts — Backend API

Backend REST en **Node.js + Express + MongoDB** para el catálogo con carrito de compras.

---

## 📁 Estructura

```
backend/
├── server.js              ← Punto de entrada
├── .env.example           ← Variables de entorno (copiar como .env)
├── package.json
├── config/
│   └── db.js              ← Conexión a MongoDB
├── models/
│   ├── Product.js         ← Catálogo de productos
│   ├── Cart.js            ← Carrito por sesión (cartId)
│   └── Order.js           ← Órdenes de compra
├── routes/
│   ├── products.js        ← GET /api/products
│   ├── cart.js            ← /api/cart
│   └── orders.js          ← /api/orders
├── middleware/
│   └── errorHandler.js    ← Errores globales
└── seed/
    └── seed.js            ← Carga los 24 productos del frontend
```

---

## 🚀 Puesta en marcha

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
```bash
cp .env.example .env
# Editar .env con tu URI de MongoDB Atlas
```

### 3. Cargar productos de ejemplo
```bash
npm run seed
```

### 4. Iniciar servidor
```bash
# Producción
npm start

# Desarrollo (con hot-reload)
npm run dev
```

El servidor corre en **http://localhost:4000** por defecto.

---

## 🔌 Endpoints

### Productos
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/products` | Lista todos los productos |
| GET | `/api/products?category=pulseras` | Filtra por categoría |
| GET | `/api/products?q=perlas` | Búsqueda de texto |
| GET | `/api/products/categories` | Conteo por categoría |
| GET | `/api/products/:id` | Producto por ID |

### Carrito
> Todos los endpoints de carrito requieren el header `X-Cart-Id` (UUID generado en el cliente).

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/cart` | Obtener carrito actual |
| POST | `/api/cart/items` | Agregar ítem |
| PUT | `/api/cart/items` | Actualizar cantidad |
| DELETE | `/api/cart/items` | Eliminar ítem |
| DELETE | `/api/cart` | Vaciar carrito |

#### Ejemplo — Agregar ítem
```json
POST /api/cart/items
X-Cart-Id: uuid-del-cliente

{
  "productId": "664abc...",
  "variant": "M",
  "qty": 1
}
```

### Órdenes
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/orders` | Crear orden desde el carrito |
| GET | `/api/orders/:orderNumber` | Consultar estado (ej: MAR-00001) |
| PATCH | `/api/orders/:orderNumber/status` | Actualizar estado |

#### Ejemplo — Crear orden
```json
POST /api/orders
X-Cart-Id: uuid-del-cliente

{
  "customer": {
    "name": "María López",
    "email": "maria@email.com",
    "phone": "+54 11 1234-5678",
    "address": "Av. Corrientes 1234",
    "city": "Buenos Aires"
  },
  "notes": "Por favor envolver para regalo",
  "shipping": 500
}
```

---

## 🛒 Flujo del carrito (sin autenticación)

1. El **frontend genera un UUID v4** la primera vez y lo guarda en `localStorage`.
2. Cada request al backend incluye ese UUID en el header `X-Cart-Id`.
3. El backend busca o crea el carrito asociado a ese ID.
4. El carrito expira automáticamente tras **72 horas** de inactividad (configurable en `.env`).
5. Al confirmar la orden, el carrito se vacía y el stock se descuenta.

---

## 🗄️ MongoDB — Colecciones

| Colección | Descripción |
|-----------|-------------|
| `products` | Catálogo completo con índice de texto |
| `carts` | Carritos activos con TTL de 72h |
| `orders` | Órdenes con historial de estados |

---

## ⚙️ Variables de entorno

| Variable | Descripción | Default |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `4000` |
| `NODE_ENV` | Ambiente | `development` |
| `MONGO_URI` | URI de MongoDB Atlas | — |
| `CLIENT_URL` | Origen del frontend (CORS) | `http://localhost:5173` |
| `CART_EXPIRY_HOURS` | Expiración del carrito (horas) | `72` |
