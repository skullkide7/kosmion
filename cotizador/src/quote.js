// Arma el objeto "cotización" a partir de un producto del catálogo
// (products-data.js, LA ÚNICA fuente de verdad, compartida con el
// sitio web — no hay copia local de productos acá). Si un producto
// fue eliminado o renombrado en el catálogo, esto falla con un error
// claro en vez de cotizar algo inexistente o desincronizado.
const { findProduct, productCode, CONCEPT_META } = require("../../products-data.js");
const company = require("./company.js");
const { buildLineItem, computeTotals } = require("./pricing.js");
const { nextQuoteNumber } = require("./counter.js");

class ProductNotFoundError extends Error {}
class InvalidClientError extends Error {}

function buildQuoteForProduct({
  category,
  productSlug,
  quantity = 1,
  discount = 0,
  client,
  licitacion = "",
  overrides = {},
}) {
  const product = findProduct(category, productSlug);
  if (!product) {
    throw new ProductNotFoundError(
      `No existe un producto "${productSlug}" en la categoría "${category}". ` +
        `Puede haber sido eliminado o renombrado en products-data.js.`
    );
  }
  if (!client || !client.email) {
    throw new InvalidClientError("Falta el email del cliente: no se puede enviar la cotización sin un destinatario.");
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new InvalidClientError("La cantidad cotizada debe ser un número mayor a 0.");
  }

  const meta = CONCEPT_META[category];
  const item = buildLineItem({
    code: productCode(product),
    description: `${product.title} (${meta ? meta.label : category})`,
    quantity,
    unitPrice: product.price,
    discount,
  });
  const totals = computeTotals([item], company.ivaRate);

  return {
    number: overrides.number || nextQuoteNumber(),
    date: overrides.date || new Date(),
    licitacion,
    client,
    items: [item],
    totals,
    // El tiempo de entrega siempre sale del producto (cada uno tiene el
    // suyo en products-data.js); el resto de las notas son las condiciones
    // generales de la empresa, salvo que se pasen overrides puntuales.
    notes: {
      ...company.defaultTerms,
      deliveryTime: product.deliveryTime || company.defaultTerms.deliveryTime,
      ...(overrides.notes || {}),
    },
    company,
    product,
    productUrl: `${company.website}/${category}/${productSlug}`,
  };
}

module.exports = { buildQuoteForProduct, ProductNotFoundError, InvalidClientError };
