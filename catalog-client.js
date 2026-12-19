// Reemplaza a products-data.js: el catálogo (categorías + productos)
// ahora se administra desde /admin y se guarda en Postgres. Esta carga
// una vez por página desde /api/catalog y expone las MISMAS variables
// y funciones globales que antes (PRODUCTS, CONCEPT_META, CONCEPT_SPECS,
// findProduct, productSlug, productCode), para no reescribir cada
// página — solo que ahora se llenan de forma asíncrona. El resto del
// sitio espera el evento "catalog:ready" antes de dibujar nada.

const CONCEPT_SPECS = {
  "electricidad": [
    ["Tensión nominal", "380V / 220V"],
    ["Grado de protección", "IP54"],
    ["Material", "Acero galvanizado"],
    ["Certificación", "IEC 61439"],
  ],
  "hardware-ia": [
    ["Procesamiento", "Edge AI on-device"],
    ["Conectividad", "Ethernet / Wi-Fi / 4G"],
    ["Resolución", "4K @ 30 fps"],
    ["Grado de protección", "IP66"],
  ],
  "software": [
    ["Tipo de licencia", "Anual, por sitio"],
    ["Despliegue", "Cloud o on-premise"],
    ["Integraciones", "API REST / MQTT"],
    ["Soporte", "8x5 remoto"],
  ],
  "sensores": [
    ["Salida", "4-20 mA / Modbus"],
    ["Rango de medición", "Según modelo"],
    ["Grado de protección", "IP65"],
    ["Calibración", "De fábrica"],
  ],
  "baterias": [
    ["Química", "LiFePO4"],
    ["Ciclos de vida", "> 6.000"],
    ["Garantía", "10 años"],
    ["Escalabilidad", "Modular"],
  ],
  "otros": [["Especificaciones", "Consultar con un ejecutivo Kosmion"]],
};

let PRODUCTS = [];
let CONCEPT_META = {};

// El catálogo se pide una sola vez por página y de forma asíncrona, pero
// los <script> que lo consumen (script.js, catalog-pages.js, cart-page.js)
// se cargan como tags normales sin defer. En una conexión lenta el último
// de esos scripts puede terminar de descargarse DESPUÉS de que la petición
// a /api/catalog ya haya resuelto, perdiéndose el evento "catalog:ready"
// para siempre (la página queda en blanco hasta recargar). onCatalogReady
// evita esa carrera: si el catálogo ya está listo, llama al callback de
// inmediato; si no, se suscribe al evento como antes.
window.catalogReady = false;
function onCatalogReady(callback) {
  if (window.catalogReady) callback();
  else document.addEventListener("catalog:ready", callback);
}

function productSlug(p) {
  return p.slug;
}
function productCode(p) {
  return p.code;
}
function findProduct(categorySlug, slug) {
  return PRODUCTS.find((p) => p.concept === categorySlug && p.slug === slug);
}

function normalizeProduct(row) {
  const discountPercent = Number(row.discount_percent);
  return {
    id: row.id,
    slug: row.slug,
    concept: row.category_slug,
    title: row.title,
    description: row.description,
    price: row.price,
    originalPrice: discountPercent > 0 ? row.original_price : null,
    rating: Number(row.rating),
    reviews: row.reviews,
    deliveryTime: row.delivery_time,
    imageUrl: row.image_url || null,
    code: row.code,
    isActive: row.is_active !== false,
    stock: row.stock != null ? Number(row.stock) : null,
    datasheets: Array.isArray(row.datasheets) ? row.datasheets : [],
    // Tallas opcionales: misma forma que el producto (price/originalPrice)
    // para poder reusar oldPriceFor()/discountLabel() tal cual con ellas.
    variants: Array.isArray(row.variants)
      ? row.variants.map((v) => ({
          name: v.name,
          price: v.price,
          originalPrice: discountPercent > 0 ? v.originalPrice : null,
        }))
      : [],
  };
}

async function loadCatalog() {
  try {
    const resp = await fetch("/api/catalog");
    const data = await resp.json();
    if (data.ok) {
      CONCEPT_META = {};
      data.categories.forEach((c) => {
        CONCEPT_META[c.slug] = { label: c.label, icon: c.icon, description: c.description, color: c.color, imageUrl: c.image_url || null };
      });
      PRODUCTS = data.products.map(normalizeProduct);
    }
  } catch (e) {
    console.error("No se pudo cargar el catálogo:", e);
  }
  window.catalogReady = true;
  document.dispatchEvent(new CustomEvent("catalog:ready"));
}

loadCatalog();
