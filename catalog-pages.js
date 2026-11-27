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
        <div class="product-card-wrap">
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
          <button type="button" class="quick-add-btn" data-category="${slug}" data-slug="${productSlug(p)}" aria-label="Añadir a mi cotización">
            <svg class="icon"><use href="#i-cart"/></svg>
          </button>
        </div>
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

  root.querySelectorAll(".quick-add-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      addToCart(btn.dataset.category, btn.dataset.slug, 1);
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

  document.title = `Producto ${product.letter} · ${product.title} — Kosmion`;

  const oldPrice = oldPriceFor(product);
  const specs = CONCEPT_SPECS[slug] || [];
  const code = productCode(product);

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
            <button type="button" class="wishlist-btn" id="wishlistBtn" aria-label="Guardar en favoritos">
              <svg class="icon"><use href="#i-heart"/></svg>
            </button>
          </div>

          <div class="action-stack">
            <button type="button" class="btn btn-primary btn-block" id="receiveQuoteBtn">Recibir cotización</button>
            <div class="quote-form" id="quoteForm" hidden>
              <input type="text" id="qfCompany" placeholder="Nombre de la empresa" autocomplete="organization" />
              <input type="text" id="qfContact" placeholder="Nombre de contacto" autocomplete="name" />
              <input type="email" id="qfEmail" placeholder="Correo corporativo" autocomplete="email" required />
              <input type="tel" id="qfPhone" placeholder="Teléfono" autocomplete="tel" />
              <input type="text" id="qfRut" placeholder="Rut de la empresa" />
              <button type="button" class="btn btn-primary btn-block" id="qfSubmit">Enviar cotización</button>
              <p class="quote-form-msg" id="qfMsg"></p>
            </div>
            <button type="button" class="btn btn-outline btn-block" id="addToCartBtn">Añadir a mi cotización</button>
            <button type="button" class="btn btn-block btn-disabled" disabled title="Próximamente">Comprar</button>
          </div>

          <ul class="specs-grid">
            ${specs.map(([k, v]) => `<li><strong>${k}</strong>${v}</li>`).join("")}
          </ul>

          <div class="product-code">Código del producto: ${code}</div>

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

  // Botón 1: Recibir cotización (de este único producto)
  const receiveQuoteBtn = document.getElementById("receiveQuoteBtn");
  const quoteForm = document.getElementById("quoteForm");
  receiveQuoteBtn.addEventListener("click", () => {
    quoteForm.hidden = false;
    receiveQuoteBtn.hidden = true;
    document.getElementById("qfEmail").focus();
  });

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
          items: [{ category: slug, productSlug: prodSlug, quantity: qty }],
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
      submitBtn.textContent = "Enviar cotización";
    }
  });

  // Botón 2: Añadir a mi cotización (carrito)
  document.getElementById("addToCartBtn").addEventListener("click", () => {
    const qty = parseInt(qtyValue.textContent, 10) || 1;
    addToCart(slug, prodSlug, qty);
    showToast(`Agregado a tu cotización (${qty} × Producto ${product.letter})`);
  });

  // Botón 3: Comprar — deshabilitado por ahora, a propósito.
}

renderCategoryPage();
renderProductPage();
