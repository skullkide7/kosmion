// Renderiza /[categoria] y /[categoria]/[producto] a partir de
// products-data.js. No hay backend: todo sale del array PRODUCTS.
// Depende de utilidades definidas en script.js (CLP, renderStars).

function pathSegments() {
  return window.location.pathname.split("/").filter(Boolean);
}

// Plantilla visual: precio "antiguo" siempre -40% sobre el precio actual.
function oldPriceFor(product) {
  return Math.round(product.price / 0.6 / 1000) * 1000;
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
      const oldPrice = oldPriceFor(p);
      return `
        <a class="product-card" href="/${slug}/${productSlug(p)}">
          <div class="product-photo concept-${slug}">
            <span class="letter-badge">${p.letter}</span>
            <svg class="icon"><use href="#${meta.icon}"/></svg>
          </div>
          <h4>Producto ${p.letter} · ${p.title}</h4>
          <div class="product-price-row">
            <span class="now">${CLP.format(p.price)}</span>
            <span class="was">${CLP.format(oldPrice)}</span>
            <span class="off">-40%</span>
          </div>
        </a>
      `;
    })
    .join("");

  root.innerHTML = `
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / ${meta.label}</div>
      <div class="category-title-row">
        <div class="category-icon-badge concept-${slug}"><svg class="icon"><use href="#${meta.icon}"/></svg></div>
        <h1>${meta.label}</h1>
      </div>
      <p class="category-intro">${meta.description}</p>
    </div>
    <div class="wrap">
      <div class="category-grid-products">${cardsHtml}</div>
    </div>
  `;
}

function renderProductPage() {
  const root = document.getElementById("productPage");
  if (!root) return;

  const [slug, prodSlug] = pathSegments();
  const meta = CONCEPT_META[slug];
  const product = PRODUCTS.find((p) => p.concept === slug && productSlug(p) === prodSlug);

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

  document.title = `Producto ${product.letter} · ${product.title} — Kosmion`;

  const oldPrice = oldPriceFor(product);
  const specs = CONCEPT_SPECS[slug] || [];
  const code = "KOS-" + product.letter + String(PRODUCTS.indexOf(product) + 1).padStart(3, "0");

  root.innerHTML = `
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / <a href="/${slug}">${meta.label}</a> / Producto ${product.letter}</div>
      <div class="product-detail">
        <div>
          <div class="gallery-main concept-${slug}"><svg class="icon"><use href="#${meta.icon}"/></svg></div>
          <div class="gallery-thumbs">
            ${[0, 1, 2, 3]
              .map(
                (i) => `<div class="thumb concept-${slug} ${i === 0 ? "active" : ""}" data-i="${i}"><svg class="icon"><use href="#${meta.icon}"/></svg></div>`
              )
              .join("")}
          </div>
        </div>
        <div class="product-info">
          <div class="brand-line">KOSMION · Producto ${product.letter}</div>
          <h1>${product.title}</h1>
          <div class="seller-row">
            <span>Vendido por <span class="seller-name">Kosmion</span></span>
            <span class="rating-row">
              <span class="stars">${renderStars(product.rating)}</span>
              <span class="count">${product.rating.toFixed(1)} (${product.reviews})</span>
            </span>
          </div>
          <span class="product-concept-tag">${meta.label}</span>
          <p style="color:var(--body);margin:14px 0 0;line-height:1.6;font-size:15px;">${product.description}</p>

          <div class="price-block">
            <span class="now">${CLP.format(product.price)}</span>
            <div class="was-row">
              <span class="was">${CLP.format(oldPrice)}</span>
              <span class="off">-40%</span>
            </div>
          </div>

          <div class="buy-row">
            <div class="qty-stepper">
              <button type="button" id="qtyMinus" aria-label="Restar"><svg class="icon"><use href="#i-minus"/></svg></button>
              <span id="qtyValue">1</span>
              <button type="button" id="qtyPlus" aria-label="Sumar"><svg class="icon"><use href="#i-plus"/></svg></button>
            </div>
            <a class="btn btn-primary" href="/#contacto" style="flex:1;min-width:220px;">Solicitar cotización</a>
            <button type="button" class="wishlist-btn" id="wishlistBtn" aria-label="Guardar en favoritos">
              <svg class="icon"><use href="#i-heart"/></svg>
            </button>
          </div>

          <ul class="specs-grid">
            ${specs.map(([k, v]) => `<li><strong>${k}</strong>${v}</li>`).join("")}
          </ul>

          <div class="product-code">Código del producto: ${code}</div>

          <div class="delivery-box">
            <div class="item"><svg class="icon"><use href="#i-truck"/></svg><span>Despacho a todo Chile mediante transporte asociado.</span></div>
            <div class="item"><svg class="icon"><use href="#i-pin"/></svg><span>Retiro bajo coordinación en Santiago, Región Metropolitana.</span></div>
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
}

renderCategoryPage();
renderProductPage();
