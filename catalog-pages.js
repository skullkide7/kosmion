// Renderiza /[categoria] y /[categoria]/[producto] a partir del
// catálogo dinámico (catalog-client.js -> /api/catalog). Depende de
// utilidades definidas en script.js (CLP, renderStars) y espera el
// evento "catalog:ready" antes de dibujar nada.

function pathSegments() {
  return window.location.pathname.split("/").filter(Boolean);
}

// Plantilla visual de respaldo: si el producto no tiene descuento
// cargado, igual se muestra un precio "antiguo" -40% solo de ejemplo.
function oldPriceFor(product) {
  if (product.originalPrice) return product.originalPrice;
  return Math.round(product.price / 0.6 / 1000) * 1000;
}

function discountLabel(product) {
  if (product.originalPrice) {
    return Math.round((1 - product.price / product.originalPrice) * 100) + "%";
  }
  return "40%";
}

// Arma el contenido del bloque de precio a partir de un objeto
// {price, originalPrice} — puede ser el producto mismo o la talla
// elegida, ambos comparten esa forma (ver normalizeProduct).
function priceBlockHtml(priceInfo) {
  const oldPrice = oldPriceFor(priceInfo);
  return `
    <span class="now">${formatPrice(priceInfo.price)}</span>
    ${
      priceInfo.price > 0
        ? `<span class="iva-note">Precio neto + IVA (19%)</span>
        <div class="was-row">
          <span class="was">${CLP.format(oldPrice)}</span>
          <span class="off">-${discountLabel(priceInfo)}</span>
        </div>`
        : ""
    }
  `;
}

function photoOrBadge(product, meta) {
  if (product.imageUrl) {
    return `<img src="${product.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`;
  }
  return `<span class="letter-badge">${product.title.charAt(0).toUpperCase()}</span><svg class="icon"><use href="#${meta.icon}"/></svg>`;
}

function renderCategoryPage() {
  const root = document.getElementById("categoryPage");
  if (!root) return;

  const [slug] = pathSegments();
  const meta = CONCEPT_META[slug];

  if (!meta) {
    root.innerHTML = `
      <div class="wrap">
        <div class="not-found">
          <h2>Categoría no encontrada</h2>
          <p><a href="/">Volver al inicio</a></p>
        </div>
      </div>`;
    return;
  }

  document.title = `${meta.label} — Kosmion`;

  const items = PRODUCTS.filter((p) => p.concept === slug);
  const cardsHtml = items
    .map((p) => {
      const priceInfo = listingPriceInfo(p);
      const oldPrice = oldPriceFor(priceInfo);
      // El agregado rápido debe coincidir con el precio mostrado en la
      // tarjeta: si hay tallas, la más barata (la misma de "Desde").
      const quickAddVariant =
        p.variants && p.variants.length > 0
          ? p.variants.reduce((min, v) => (v.price < min.price ? v : min), p.variants[0]).name
          : "";
      return `
        <div class="product-card-wrap">
          <a class="product-card" href="/${slug}/${productSlug(p)}">
            <div class="product-photo cat-color-${meta.color}">
              ${photoOrBadge(p, meta)}
            </div>
            <h4>${p.title}</h4>
            <div class="product-price-row">
              ${priceInfo.isFrom && priceInfo.price > 0 ? `<span class="from-label">Desde</span>` : ""}
              <span class="now">${formatPrice(priceInfo.price)}</span>
              ${priceInfo.price > 0 ? `<span class="iva-note">+ IVA</span><span class="was">${CLP.format(oldPrice)}</span><span class="off">-${discountLabel(priceInfo)}</span>` : ""}
            </div>
          </a>
          ${
            p.isActive === false
              ? `<span class="quick-add-offline" title="No disponible para cotización">OFFLINE</span>`
              : `<button type="button" class="quick-add-btn" data-category="${slug}" data-slug="${productSlug(p)}" data-variant="${quickAddVariant}" aria-label="Añadir a mi cotización">
            <svg class="icon"><use href="#i-cart"/></svg>
          </button>`
          }
        </div>
      `;
    })
    .join("");

  root.innerHTML = `
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / ${meta.label}</div>
      <div class="category-title-row">
        <div class="category-icon-badge cat-color-${meta.color}">${
          meta.imageUrl
            ? `<img src="${meta.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
            : `<svg class="icon"><use href="#${meta.icon}"/></svg>`
        }</div>
        <h1>${meta.label}</h1>
      </div>
      <p class="category-intro">${meta.description}</p>
    </div>
    <div class="wrap">
      <div class="category-grid-products">${cardsHtml || '<p style="color:var(--body);">Todavía no hay productos en esta categoría.</p>'}</div>
    </div>
  `;

  root.querySelectorAll(".quick-add-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      addToCart(btn.dataset.category, btn.dataset.slug, 1, btn.dataset.variant || undefined);
      showToast("Agregado a tu cotización");
    });
  });
}

function renderProductPage() {
  const root = document.getElementById("productPage");
  if (!root) return;

  const [slug, prodSlug] = pathSegments();
  const meta = CONCEPT_META[slug];
  const product = findProduct(slug, prodSlug);

  if (!meta || !product) {
    root.innerHTML = `
      <div class="wrap">
        <div class="not-found">
          <h2>Producto no encontrado</h2>
          <p><a href="/">Volver al inicio</a></p>
        </div>
      </div>`;
    return;
  }

  document.title = `${product.title} — Kosmion`;

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
  // Tallas: opcionales. Sin ninguna, el producto se comporta
  // exactamente igual que antes (un solo precio, sin fila de botones).
  // Con tallas, la primera queda elegida por defecto.
  let selectedVariantIndex = 0;
  const specs = CONCEPT_SPECS[slug] || [];
  const code = productCode(product);
  const mainPhoto = product.imageUrl
    ? `<img src="${product.imageUrl}" alt="${product.title}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
    : `<svg class="icon"><use href="#${meta.icon}"/></svg>`;
  const thumbContent = product.imageUrl
    ? `<img src="${product.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
    : `<svg class="icon"><use href="#${meta.icon}"/></svg>`;

  root.innerHTML = `
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / <a href="/${slug}">${meta.label}</a> / ${product.title}</div>
      <div class="product-detail">
        <div>
          <div class="gallery-main cat-color-${meta.color}">${mainPhoto}</div>
          <div class="gallery-thumbs">
            ${[0, 1, 2, 3]
              .map((i) => `<div class="thumb cat-color-${meta.color} ${i === 0 ? "active" : ""}" data-i="${i}">${thumbContent}</div>`)
              .join("")}
          </div>
        </div>
        <div class="product-info">
          <div class="brand-line">KOSMION · ${meta.label}</div>
          <h1>${product.title}</h1>
          <div class="seller-row">
            <span>Vendido por <span class="seller-name">Kosmion</span></span>
            <span class="rating-row">
              <span class="stars">${renderStars(product.rating)}</span>
              <span class="count">${product.rating.toFixed(1)} (${product.reviews})</span>
            </span>
          </div>
          <span class="product-concept-tag">${meta.label}</span>
          <span class="product-status-badge ${product.isActive === false ? "status-offline" : "status-online"}">
            ${product.isActive === false ? "● Offline" : "● En línea"}
          </span>
          <p style="color:var(--body);margin:14px 0 0;line-height:1.6;font-size:15px;">${product.description}</p>

          ${
            hasVariants
              ? `<div class="variant-row" id="variantRow">
                  ${product.variants
                    .map(
                      (v, i) =>
                        `<button type="button" class="variant-btn${i === 0 ? " active" : ""}" data-variant-index="${i}">${v.name}</button>`
                    )
                    .join("")}
                </div>`
              : ""
          }

          <div class="price-block" id="priceBlock">${priceBlockHtml(hasVariants ? product.variants[0] : product)}</div>
          ${product.stock > 0 ? `<p class="stock-note">Stock disponible: ${product.stock} unidad${product.stock === 1 ? "" : "es"}</p>` : ""}

          <div class="buy-row">
            <div class="qty-stepper">
              <button type="button" id="qtyMinus" aria-label="Restar"><svg class="icon"><use href="#i-minus"/></svg></button>
              <span id="qtyValue">1</span>
              <button type="button" id="qtyPlus" aria-label="Sumar"><svg class="icon"><use href="#i-plus"/></svg></button>
            </div>
            <button type="button" class="wishlist-btn" id="wishlistBtn" aria-label="Guardar en favoritos">
              <svg class="icon"><use href="#i-heart"/></svg>
            </button>
          </div>

          <div class="action-stack">
            ${
              product.isActive === false
                ? `<p class="offline-notice">Este producto no está disponible para cotización en este momento.</p>`
                : `<button type="button" class="btn btn-primary btn-block" id="addToCartBtn">Añadir este producto a mi lista de cotizaciones</button>
            <div class="quote-form" id="quoteForm">
              <p class="quote-form-title">Cotizar ahora</p>
              <input type="text" id="qfCompany" placeholder="Nombre de la empresa" autocomplete="organization" />
              <input type="text" id="qfContact" placeholder="Nombre de contacto" autocomplete="name" />
              <input type="email" id="qfEmail" placeholder="Correo corporativo" autocomplete="email" required />
              <input type="tel" id="qfPhone" placeholder="Teléfono" autocomplete="tel" />
              <input type="text" id="qfRut" placeholder="Rut de la empresa" />
              <button type="button" class="btn btn-glass-green btn-block" id="qfSubmit">Recibir una cotización solo por este producto</button>
              <p class="quote-form-msg" id="qfMsg"></p>
            </div>`
            }
            <!-- Botón "Comprar" oculto hasta tener una cuenta para recibir pagos configurada.
                 <button type="button" class="btn btn-block btn-disabled" disabled title="Próximamente">Comprar</button> -->
          </div>

          <ul class="specs-grid">
            ${specs.map(([k, v]) => `<li><strong>${k}</strong>${v}</li>`).join("")}
          </ul>

          <div class="product-code">Código del producto: ${code}</div>

          ${
            product.datasheets && product.datasheets.length > 0
              ? `<div class="datasheets-box">
                  <h4>Fichas técnicas</h4>
                  ${product.datasheets
                    .map(
                      (d) =>
                        `<a class="datasheet-download" href="${d.url}" target="_blank" rel="noopener">
                          <svg class="icon"><use href="#i-file"/></svg>${d.name}
                        </a>`
                    )
                    .join("")}
                </div>`
              : ""
          }

          <div class="delivery-box">
            <div class="item"><svg class="icon"><use href="#i-truck"/></svg><span><strong>Tiempo de entrega: ${product.deliveryTime}.</strong> Despacho a todo Chile mediante transporte asociado.</span></div>
            <div class="item"><svg class="icon"><use href="#i-pin"/></svg><span>Retiro bajo coordinación en Antofagasta, Chile.</span></div>
            <div class="item"><svg class="icon"><use href="#i-shield"/></svg><span>Instalación y puesta en marcha disponibles como servicio adicional.</span></div>
          </div>
        </div>
      </div>
    </div>
  `;

  const qtyValue = document.getElementById("qtyValue");
  document.getElementById("qtyMinus").addEventListener("click", () => {
    qtyValue.textContent = String(Math.max(1, parseInt(qtyValue.textContent, 10) - 1));
  });
  document.getElementById("qtyPlus").addEventListener("click", () => {
    qtyValue.textContent = String(parseInt(qtyValue.textContent, 10) + 1);
  });
  document.getElementById("wishlistBtn").addEventListener("click", (e) => {
    e.currentTarget.classList.toggle("active");
  });
  document.querySelectorAll(".gallery-thumbs .thumb").forEach((thumb) => {
    thumb.addEventListener("click", () => {
      document.querySelectorAll(".gallery-thumbs .thumb").forEach((t) => t.classList.remove("active"));
      thumb.classList.add("active");
    });
  });

  if (hasVariants) {
    document.querySelectorAll(".variant-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVariantIndex = Number(btn.dataset.variantIndex);
        document.querySelectorAll(".variant-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("priceBlock").innerHTML = priceBlockHtml(product.variants[selectedVariantIndex]);
      });
    });
  }

  // Formulario "Cotizar ahora" y botón de carrito: no existen en el DOM
  // si el producto está offline (ver action-stack más arriba).
  if (product.isActive !== false) {
  document.getElementById("qfSubmit").addEventListener("click", async () => {
    const msg = document.getElementById("qfMsg");
    const email = document.getElementById("qfEmail").value.trim();
    const company = document.getElementById("qfCompany").value.trim();
    const contact = document.getElementById("qfContact").value.trim();
    const phone = document.getElementById("qfPhone").value.trim();
    const rut = document.getElementById("qfRut").value.trim();
    const qty = parseInt(qtyValue.textContent, 10) || 1;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = "Ingresa un email válido.";
      msg.className = "quote-form-msg error";
      return;
    }

    const submitBtn = document.getElementById("qfSubmit");
    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando...";
    msg.textContent = "";
    msg.className = "quote-form-msg";

    try {
      const resp = await fetch("/api/cotizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              category: slug,
              productSlug: prodSlug,
              quantity: qty,
              variantName: hasVariants ? product.variants[selectedVariantIndex].name : undefined,
            },
          ],
          client: { name: company, contactName: contact, email, phone, rut },
        }),
      });
      const data = await resp.json();
      if (data.ok) {
        msg.textContent = `Listo — te enviamos la cotización N° ${data.number} a ${email}.`;
        msg.className = "quote-form-msg success";
      } else {
        msg.textContent = data.error || "No pudimos enviar la cotización.";
        msg.className = "quote-form-msg error";
      }
    } catch {
      msg.textContent = "Error de conexión. Intenta nuevamente.";
      msg.className = "quote-form-msg error";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Recibir una cotización solo por este producto";
    }
  });

  // Botón: Añadir a mi lista de cotizaciones (carrito)
  document.getElementById("addToCartBtn").addEventListener("click", () => {
    const qty = parseInt(qtyValue.textContent, 10) || 1;
    const variantName = hasVariants ? product.variants[selectedVariantIndex].name : undefined;
    addToCart(slug, prodSlug, qty, variantName);
    showToast(`Agregado a tu cotización (${qty} × ${product.title}${variantName ? ` — ${variantName}` : ""})`);
  });
  } // product.isActive !== false

  // Botón "Comprar" — deshabilitado por ahora, a propósito.
}

onCatalogReady(() => {
  renderCategoryPage();
  renderProductPage();
});
