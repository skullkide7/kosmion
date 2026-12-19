const { requireAdmin } = require("../../lib/auth.js");
const { createProduct, updateProduct, deleteProduct } = require("../../lib/catalog.js");

// Stock es opcional: "" o ausente = no se lleva stock para este
// producto (null, no se muestra en su ficha). Un entero >= 0 lo fija.
function parseStock(value) {
  if (value === "" || value == null) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("El stock debe ser un número entero mayor o igual a 0.");
  }
  return n;
}

// Fichas técnicas: lista libre de { name, url } (los PDFs ya se
// subieron antes a Blob vía /api/admin/upload; acá solo se valida la
// forma). Sin límite de cantidad, a propósito.
function parseDatasheets(value) {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new Error("Las fichas técnicas deben ser una lista.");
  }
  return value
    .filter((d) => d && typeof d.url === "string" && d.url)
    .map((d) => ({ name: String(d.name || "Ficha técnica").trim().slice(0, 200), url: d.url }));
}

// Tallas/variantes: opcionales, lista libre de { name, originalPrice }.
// Vacía (default) = el producto usa un solo precio, igual que antes.
// El mismo descuento del producto se le aplica a cada talla al leer.
function parseVariants(value) {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new Error("Las tallas deben ser una lista.");
  }
  return value.map((v) => {
    const name = String(v?.name || "").trim();
    const originalPrice = Number(v?.originalPrice);
    if (!name) {
      throw new Error("Cada talla necesita un nombre.");
    }
    if (!Number.isFinite(originalPrice) || originalPrice < 0) {
      throw new Error(`El precio de la talla "${name}" debe ser un número mayor o igual a 0.`);
    }
    return { name: name.slice(0, 60), originalPrice };
  });
}

function parsePayload(body) {
  const originalPrice = Number(body.originalPrice);
  const discountPercent = body.discountPercent === "" || body.discountPercent == null ? 0 : Number(body.discountPercent);
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    throw new Error("El precio original debe ser un número mayor o igual a 0 (0 = pendiente de cotización).");
  }
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 95) {
    throw new Error("El descuento debe ser un porcentaje entre 0 y 95.");
  }
  return {
    categorySlug: body.categorySlug,
    title: (body.title || "").trim(),
    description: (body.description || "").trim(),
    originalPrice,
    discountPercent,
    deliveryTime: (body.deliveryTime || "Consultar").trim(),
    imageUrl: body.imageUrl || null,
    stock: parseStock(body.stock),
    datasheets: parseDatasheets(body.datasheets),
    variants: parseVariants(body.variants),
  };
}

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "POST") {
      const payload = parsePayload(req.body || {});
      if (!payload.categorySlug) {
        res.status(400).json({ ok: false, error: "Falta la categoría del producto." });
        return;
      }
      if (!payload.title) {
        res.status(400).json({ ok: false, error: "El título del producto es obligatorio." });
        return;
      }
      const product = await createProduct(payload);
      res.status(200).json({ ok: true, product });
      return;
    }

    if (req.method === "PUT") {
      const id = Number(req.query?.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ ok: false, error: "Falta el id del producto a editar." });
        return;
      }
      const body = req.body || {};
      const fields = {};
      if (body.title != null) fields.title = String(body.title).trim();
      if (body.description != null) fields.description = String(body.description).trim();
      if (body.deliveryTime != null) fields.deliveryTime = String(body.deliveryTime).trim();
      if (body.imageUrl != null) fields.imageUrl = body.imageUrl || null;
      if (body.categorySlug != null) fields.categorySlug = body.categorySlug;
      if (body.isActive != null) fields.isActive = Boolean(body.isActive);
      if (body.stock !== undefined) fields.stock = parseStock(body.stock);
      if (body.datasheets !== undefined) fields.datasheets = parseDatasheets(body.datasheets);
      if (body.variants !== undefined) fields.variants = parseVariants(body.variants);
      if (body.originalPrice != null) {
        const v = Number(body.originalPrice);
        if (!Number.isFinite(v) || v < 0) throw new Error("El precio original debe ser un número mayor o igual a 0 (0 = pendiente de cotización).");
        fields.originalPrice = v;
      }
      if (body.discountPercent != null) {
        const v = Number(body.discountPercent);
        if (!Number.isFinite(v) || v < 0 || v > 95) throw new Error("El descuento debe ser un porcentaje entre 0 y 95.");
        fields.discountPercent = v;
      }
      const product = await updateProduct(id, fields);
      res.status(200).json({ ok: true, product });
      return;
    }

    if (req.method === "DELETE") {
      const id = Number(req.query?.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ ok: false, error: "Falta el id del producto a eliminar." });
        return;
      }
      await deleteProduct(id);
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ ok: false, error: "Método no permitido." });
  } catch (err) {
    console.error("Error en /api/admin/products:", err);
    res.status(400).json({ ok: false, error: err.message || "No se pudo completar la operación." });
  }
};
