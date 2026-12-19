// Catálogo dinámico (categorías + productos) en Postgres. Reemplaza a
// products-data.js como fuente de verdad: el sitio público, el admin
// y el cotizador leen todos de acá.
const { getSql } = require("./db.js");

const OTROS_SLUG = "otros";

// Paleta estándar para el fondo de color de cada categoría (ícono o foto
// se muestran encima). Antes esto estaba a mano en el CSS, una regla por
// categoría (.concept-sensores, .concept-baterias, etc.), así que una
// categoría creada desde el admin se quedaba sin ninguna — de ahí la
// inconsistencia. Ahora toda categoría recibe un color de esta lista,
// por eso las clases CSS correspondientes (cat-color-*) también cubren
// nombres sin equivalente histórico.
const COLORS = ["purple", "dark", "blue", "orange", "green", "gray", "red", "teal", "gold", "pink"];

// Mantiene el color original de las categorías que ya existían con un
// diseño fijo, para no "mover el queso" visualmente al migrar.
const LEGACY_COLOR_BY_SLUG = {
  electricidad: "purple",
  "hardware-ia": "dark",
  software: "blue",
  sensores: "orange",
  baterias: "green",
  otros: "gray",
};

// Asigna un color determinístico (mismo slug → mismo color, siempre) a
// cualquier categoría que no tenga uno guardado todavía.
function colorForSlug(slug) {
  if (LEGACY_COLOR_BY_SLUG[slug]) return LEGACY_COLOR_BY_SLUG[slug];
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return COLORS[hash % COLORS.length];
}

function slugify(text) {
  return (
    (text || "")
      .toString()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "item"
  );
}

async function ensureTables() {
  const sql = getSql();
  await sql`CREATE TABLE IF NOT EXISTS categories (
    slug TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'i-gear',
    description TEXT NOT NULL DEFAULT '',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS color TEXT`;
  await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT`;
  await sql`CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL,
    category_slug TEXT NOT NULL REFERENCES categories(slug) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    original_price INT NOT NULL,
    discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
    rating NUMERIC(2,1) NOT NULL DEFAULT 5.0,
    reviews INT NOT NULL DEFAULT 0,
    delivery_time TEXT NOT NULL DEFAULT 'Consultar',
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (category_slug, slug)
  )`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true`;
  // Stock opcional: NULL = no se lleva control de stock para este
  // producto (no se muestra nada en su ficha). Con un número > 0 se
  // muestra "Stock disponible"; con 0 tampoco se muestra.
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INT`;
  // Fichas técnicas: lista [{ name, url }] de PDFs adjuntos, cantidad
  // libre. Se guarda como JSONB; @neondatabase/serverless la devuelve
  // ya parseada como arreglo JS, así que no hace falta JSON.parse al
  // leer (sí JSON.stringify + ::jsonb al escribir, ver updateProduct).
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS datasheets JSONB NOT NULL DEFAULT '[]'::jsonb`;
  // Tallas/variantes opcionales: lista [{ name, originalPrice }]. Vacía
  // (default) = el producto usa un solo precio, tal como antes. Foto,
  // descripción, colores y fichas técnicas siguen siendo del producto,
  // no de la talla — solo el precio cambia entre tallas, por eso cada
  // una guarda nada más que su nombre y su propio precio original (el
  // mismo discount_percent del producto se le aplica a todas).
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS variants JSONB NOT NULL DEFAULT '[]'::jsonb`;
}

async function ensureOtrosCategory() {
  const sql = getSql();
  await sql`
    INSERT INTO categories (slug, label, icon, description, sort_order)
    VALUES (${OTROS_SLUG}, 'Otros', 'i-gear', 'Productos sin una categoría específica asignada.', 999)
    ON CONFLICT (slug) DO NOTHING
  `;
}

// Migra el catálogo estático de products-data.js la primera vez que
// corre (si ya hay categorías, no hace nada — es idempotente).
async function ensureSeeded() {
  const sql = getSql();
  await ensureTables();
  const existing = await sql`SELECT count(*)::int AS n FROM categories`;
  if (existing[0].n > 0) return;

  const { PRODUCTS, CONCEPT_META } = require("../products-data.js");

  let order = 0;
  for (const slug of Object.keys(CONCEPT_META)) {
    const meta = CONCEPT_META[slug];
    await sql`
      INSERT INTO categories (slug, label, icon, description, sort_order)
      VALUES (${slug}, ${meta.label}, ${meta.icon}, ${meta.description}, ${order})
      ON CONFLICT (slug) DO NOTHING
    `;
    order += 1;
  }
  await ensureOtrosCategory();

  for (const p of PRODUCTS) {
    const originalPrice = p.originalPrice || p.price;
    const discountPercent = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 10000) / 100 : 0;
    const prodSlug = "producto-" + p.letter.toLowerCase();
    await sql`
      INSERT INTO products
        (slug, category_slug, title, description, original_price, discount_percent, rating, reviews, delivery_time)
      VALUES
        (${prodSlug}, ${p.concept}, ${p.title}, ${p.description}, ${originalPrice}, ${discountPercent}, ${p.rating}, ${p.reviews}, ${p.deliveryTime})
      ON CONFLICT (category_slug, slug) DO NOTHING
    `;
  }
}

function withComputed(row) {
  if (!row) return row;
  const discountPercent = Number(row.discount_percent);
  const variants = Array.isArray(row.variants)
    ? row.variants.map((v) => ({
        name: v.name,
        originalPrice: v.originalPrice,
        price: Math.round(v.originalPrice * (1 - discountPercent / 100)),
      }))
    : [];
  return {
    ...row,
    price: Math.round(row.original_price * (1 - discountPercent / 100)),
    code: "KOS-" + String(row.id).padStart(5, "0"),
    variants,
  };
}

// Le da un color a cualquier categoría que todavía no tenga uno
// asignado (creada antes de este cambio, o por una edición que no lo
// especificó). Es barato: normalmente no encuentra ninguna fila.
async function ensureCategoryColors() {
  const sql = getSql();
  const rows = await sql`SELECT slug FROM categories WHERE color IS NULL`;
  for (const row of rows) {
    await sql`UPDATE categories SET color = ${colorForSlug(row.slug)} WHERE slug = ${row.slug}`;
  }
}

async function getCategories() {
  const sql = getSql();
  await ensureSeeded();
  await ensureCategoryColors();
  return sql`SELECT * FROM categories ORDER BY sort_order ASC, label ASC`;
}

async function getCategory(slug) {
  const sql = getSql();
  await ensureSeeded();
  await ensureCategoryColors();
  const rows = await sql`SELECT * FROM categories WHERE slug = ${slug}`;
  return rows[0] || null;
}

async function getProducts({ category } = {}) {
  const sql = getSql();
  await ensureSeeded();
  const rows = category
    ? await sql`SELECT * FROM products WHERE category_slug = ${category} ORDER BY id ASC`
    : await sql`SELECT * FROM products ORDER BY id ASC`;
  return rows.map(withComputed);
}

async function getProduct(categorySlug, productSlug) {
  const sql = getSql();
  await ensureSeeded();
  const rows = await sql`
    SELECT * FROM products WHERE category_slug = ${categorySlug} AND slug = ${productSlug}
  `;
  return withComputed(rows[0] || null);
}

async function getProductById(id) {
  const sql = getSql();
  const rows = await sql`SELECT * FROM products WHERE id = ${id}`;
  return withComputed(rows[0] || null);
}

async function createCategory({ label, icon, description, color, imageUrl }) {
  const sql = getSql();
  const slug = slugify(label);
  const finalColor = COLORS.includes(color) ? color : colorForSlug(slug);
  const rows = await sql`
    INSERT INTO categories (slug, label, icon, description, sort_order, color, image_url)
    VALUES (${slug}, ${label}, ${icon || "i-gear"}, ${description || ""}, 500, ${finalColor}, ${imageUrl || null})
    ON CONFLICT (slug) DO NOTHING
    RETURNING *
  `;
  if (rows.length === 0) {
    throw new Error(`Ya existe una categoría con un nombre equivalente ("${slug}").`);
  }
  return rows[0];
}

// Edita nombre/ícono/descripción/color/foto de una categoría existente.
// El slug (y por lo tanto sus URLs) no cambia, igual que con los
// productos. imageUrl puede llegar como "" a propósito (el botón
// "Quitar foto" del admin) para volver al ícono + color.
async function updateCategory(slug, { label, icon, description, color, imageUrl }) {
  const sql = getSql();
  const current = await getCategory(slug);
  if (!current) throw new Error("La categoría no existe.");

  const next = {
    label: label ?? current.label,
    icon: icon ?? current.icon,
    description: description ?? current.description,
    color: color ?? current.color,
    image_url: imageUrl ?? current.image_url,
  };

  const rows = await sql`
    UPDATE categories SET
      label = ${next.label},
      icon = ${next.icon},
      description = ${next.description},
      color = ${next.color},
      image_url = ${next.image_url}
    WHERE slug = ${slug}
    RETURNING *
  `;
  return rows[0];
}

// mode: "delete" borra también los productos de la categoría.
// mode: "reassign" los mueve a "Otros" antes de borrar la categoría.
async function deleteCategory(slug, mode) {
  const sql = getSql();
  if (slug === OTROS_SLUG) {
    throw new Error('No se puede eliminar la categoría "Otros".');
  }
  if (mode === "reassign") {
    await ensureOtrosCategory();
    await sql`UPDATE products SET category_slug = ${OTROS_SLUG}, updated_at = now() WHERE category_slug = ${slug}`;
  } else {
    await sql`DELETE FROM products WHERE category_slug = ${slug}`;
  }
  await sql`DELETE FROM categories WHERE slug = ${slug}`;
}

async function createProduct({ categorySlug, title, description, originalPrice, discountPercent, deliveryTime, imageUrl, stock, datasheets, variants }) {
  const sql = getSql();
  const category = await getCategory(categorySlug);
  if (!category) throw new Error(`La categoría "${categorySlug}" no existe.`);

  let baseSlug = slugify(title);
  let slug = baseSlug;
  for (let i = 2; i <= 50; i++) {
    const existing = await sql`SELECT 1 FROM products WHERE category_slug = ${categorySlug} AND slug = ${slug}`;
    if (existing.length === 0) break;
    slug = `${baseSlug}-${i}`;
  }

  const rows = await sql`
    INSERT INTO products (slug, category_slug, title, description, original_price, discount_percent, delivery_time, image_url, stock, datasheets, variants)
    VALUES (${slug}, ${categorySlug}, ${title}, ${description || ""}, ${originalPrice}, ${discountPercent || 0}, ${deliveryTime || "Consultar"}, ${imageUrl || null}, ${stock ?? null}, ${JSON.stringify(datasheets || [])}::jsonb, ${JSON.stringify(variants || [])}::jsonb)
    RETURNING *
  `;
  return withComputed(rows[0]);
}

async function updateProduct(id, fields) {
  const sql = getSql();
  const current = await getProductById(id);
  if (!current) throw new Error("El producto no existe.");

  const next = {
    title: fields.title ?? current.title,
    description: fields.description ?? current.description,
    original_price: fields.originalPrice ?? current.original_price,
    discount_percent: fields.discountPercent ?? current.discount_percent,
    delivery_time: fields.deliveryTime ?? current.delivery_time,
    image_url: fields.imageUrl ?? current.image_url,
    category_slug: fields.categorySlug ?? current.category_slug,
    is_active: fields.isActive ?? current.is_active,
    // stock es opcional y puede limpiarse a NULL a propósito, así que
    // (a diferencia de los demás campos) no usa ?? : eso impediría
    // borrarlo, porque null ?? x cae de vuelta a x.
    stock: fields.stock !== undefined ? fields.stock : current.stock,
    // Mismo motivo que stock: [] es un valor válido (borrar todas las
    // fichas), así que también se distingue de "no tocar" con !== undefined.
    datasheets: fields.datasheets !== undefined ? fields.datasheets : current.datasheets,
    // current.variants ya viene con el precio calculado (withComputed);
    // se guarda solo name/originalPrice para no persistir ese cálculo
    // derivado — se vuelve a calcular siempre al leer.
    variants: (fields.variants !== undefined ? fields.variants : current.variants).map((v) => ({
      name: v.name,
      originalPrice: v.originalPrice,
    })),
  };

  const rows = await sql`
    UPDATE products SET
      title = ${next.title},
      description = ${next.description},
      original_price = ${next.original_price},
      discount_percent = ${next.discount_percent},
      delivery_time = ${next.delivery_time},
      image_url = ${next.image_url},
      category_slug = ${next.category_slug},
      is_active = ${next.is_active},
      stock = ${next.stock},
      datasheets = ${JSON.stringify(next.datasheets || [])}::jsonb,
      variants = ${JSON.stringify(next.variants)}::jsonb,
      updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `;
  return withComputed(rows[0]);
}

async function deleteProduct(id) {
  const sql = getSql();
  await sql`DELETE FROM products WHERE id = ${id}`;
}

module.exports = {
  OTROS_SLUG,
  COLORS,
  slugify,
  ensureSeeded,
  getCategories,
  updateCategory,
  getCategory,
  getProducts,
  getProduct,
  getProductById,
  createCategory,
  deleteCategory,
  createProduct,
  updateProduct,
  deleteProduct,
};
