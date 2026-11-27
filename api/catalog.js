// Catálogo público (sin autenticación): categorías + productos desde
// Postgres. El sitio entero (home, categorías, fichas, carrito) y el
// cotizador leen de acá — ya no hay copia estática del catálogo.
const { getCategories, getProducts } = require("../lib/catalog.js");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ ok: false, error: "Método no permitido." });
    return;
  }
  try {
    const [categories, products] = await Promise.all([getCategories(), getProducts()]);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=120");
    res.status(200).json({ ok: true, categories, products });
  } catch (err) {
    console.error("Error en /api/catalog:", err);
    res.status(500).json({ ok: false, error: "No pudimos cargar el catálogo." });
  }
};
