// Carrusel de catálogo + tarjetas de categoría: datos dinámicos desde
// /api/catalog (vía catalog-client.js). Se dibujan recién cuando el
// catálogo termina de cargar.
const CLP = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

// Un precio en 0 no es "gratis": es un producto a medida sin precio de
// lista, que se cotiza caso a caso (nunca se muestra como $0).
function formatPrice(price) {
  return price > 0 ? CLP.format(price) : "Pendiente de cotización";
}

// Precio a mostrar en un listado (home, grilla de categoría), donde
// todavía no se ha elegido ninguna talla: si el producto tiene tallas,
// es el de la más barata, con isFrom=true para anteponer "Desde". El
// precio "original" del producto (precio sin tallas) nunca se usa acá
// una vez que hay tallas, aunque siga guardado en la base de datos.
function listingPriceInfo(p) {
  if (p.variants && p.variants.length > 0) {
    const cheapest = p.variants.reduce((min, v) => (v.price < min.price ? v : min), p.variants[0]);
    return { price: cheapest.price, originalPrice: cheapest.originalPrice, isFrom: true };
  }
  return { price: p.price, originalPrice: p.originalPrice, isFrom: false };
}

function renderStars(rating) {
  let html = "";
  for (let i = 1; i <= 5; i++) {
    const fill = Math.max(0, Math.min(1, rating - (i - 1)));
    if (fill >= 1) {
      html += '<svg class="icon"><use href="#i-star"/></svg>';
    } else if (fill > 0) {
      html += `<svg class="icon" style="opacity:${0.35 + fill * 0.65}"><use href="#i-star"/></svg>`;
    } else {
      html += '<svg class="icon" style="opacity:0.25"><use href="#i-star"/></svg>';
    }
  }
  return html;
}

function renderProductCard(p) {
  const meta = CONCEPT_META[p.concept] || { icon: "i-gear", label: p.concept, color: "gray" };
  const priceInfo = listingPriceInfo(p);
  const discountPct = priceInfo.originalPrice ? Math.round((1 - priceInfo.price / priceInfo.originalPrice) * 100) : null;
  const photo = p.imageUrl
    ? `<img src="${p.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
    : `<span class="letter-badge">${p.title.charAt(0).toUpperCase()}</span><svg class="icon"><use href="#${meta.icon}"/></svg>`;
  // El agregado rápido debe coincidir con el precio mostrado ("Desde"):
  // si hay tallas, la más barata.
  const quickAddVariant =
    p.variants && p.variants.length > 0
      ? p.variants.reduce((min, v) => (v.price < min.price ? v : min), p.variants[0]).name
      : "";
  return `
    <div class="product-card-wrap">
      <a class="product-card" href="/${p.concept}/${productSlug(p)}">
        <div class="product-photo cat-color-${meta.color}">
          ${photo}
        </div>
        <span class="product-concept-tag">${meta.label}</span>
        <h4>${p.title}</h4>
        <p class="product-desc">${p.description}</p>
        <div class="product-stars">
          ${renderStars(p.rating)}
          <span class="count">${p.rating.toFixed(1)} (${p.reviews})</span>
        </div>
        <div class="product-price-row">
          ${priceInfo.isFrom && priceInfo.price > 0 ? `<span class="from-label">Desde</span>` : ""}
          <span class="now">${formatPrice(priceInfo.price)}</span>
          ${priceInfo.price > 0 ? `<span class="iva-note">+ IVA</span>` : ""}
          ${priceInfo.price > 0 && priceInfo.originalPrice ? `<span class="was">${CLP.format(priceInfo.originalPrice)}</span><span class="off">-${discountPct}%</span>` : ""}
        </div>
        <span class="product-cta">Cotizar <svg class="icon"><use href="#i-arrow"/></svg></span>
      </a>
      ${
        p.isActive === false
          ? `<span class="quick-add-offline" title="No disponible para cotización">OFFLINE</span>`
          : `<button type="button" class="quick-add-btn" data-category="${p.concept}" data-slug="${productSlug(p)}" data-variant="${quickAddVariant}" aria-label="Añadir a mi cotización">
            <svg class="icon"><use href="#i-cart"/></svg>
          </button>`
      }
    </div>
  `;
}

function renderHomeCatalogSections() {
  const productTrack = document.getElementById("productTrack");
  if (productTrack) {
    const cardsHtml = PRODUCTS.map(renderProductCard).join("");
    // Duplicado una vez para que el loop de CSS (translateX(-50%)) sea parejo.
    productTrack.innerHTML = cardsHtml + cardsHtml;

    productTrack.querySelectorAll(".quick-add-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        addToCart(btn.dataset.category, btn.dataset.slug, 1, btn.dataset.variant || undefined);
        showToast("Agregado a tu cotización");
      });
    });
  }

  const categoryGrid = document.getElementById("categoryGrid");
  if (categoryGrid) {
    categoryGrid.innerHTML = Object.keys(CONCEPT_META)
      .filter((slug) => slug !== "otros")
      .map((slug) => {
        const meta = CONCEPT_META[slug];
        const badge = meta.imageUrl
          ? `<img src="${meta.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
          : `<svg class="icon"><use href="#${meta.icon}"/></svg>`;
        return `
          <a class="service-card" href="/${slug}">
            <div class="service-icon cat-color-${meta.color}">${badge}</div>
            <h3>${meta.label}</h3>
            <div class="service-desc"><p>${meta.description}</p></div>
            <span class="cta"><span class="cta-label">Ver productos</span> <svg class="icon"><use href="#i-arrow"/></svg></span>
          </a>
        `;
      })
      .join("");
    markClippedDescriptions();
  }
}

// Marca las descripciones que no caben en 4 líneas, para desvanecer el
// final e invitar a leer el resto en la página de la categoría.
function markClippedDescriptions() {
  document.querySelectorAll("#categoryGrid .service-card").forEach((card) => {
    const desc = card.querySelector(".service-desc p");
    const clipped = desc.scrollHeight > desc.clientHeight + 2;
    desc.classList.toggle("is-clipped", clipped);
    card.querySelector(".cta-label").textContent = clipped ? "Leer más y ver productos" : "Ver productos";
  });
}
window.addEventListener("resize", markClippedDescriptions);
if (document.fonts) document.fonts.ready.then(markClippedDescriptions);

onCatalogReady(renderHomeCatalogSections);

// Barra superior: pasa a morado al bajar y vuelve a blanco arriba del todo.
const siteHeader = document.querySelector(".site-header");
if (siteHeader) {
  const updateHeader = () => siteHeader.classList.toggle("is-scrolled", window.scrollY > 10);
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}

// Mobile nav toggle
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  const setMenu = (isOpen) => {
    navLinks.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  };
  setMenu(false);
  menuToggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("is-open")));
  navLinks.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
}

// Testimonials carousel
const track = document.getElementById("testiTrack");
const prevBtn = document.getElementById("testiPrev");
const nextBtn = document.getElementById("testiNext");

function scrollByCard(direction) {
  if (!track) return;
  const card = track.querySelector(".testi-card");
  const amount = card ? card.getBoundingClientRect().width + 20 : 340;
  track.scrollBy({ left: direction * amount, behavior: "smooth" });
}

if (prevBtn) prevBtn.addEventListener("click", () => scrollByCard(-1));
if (nextBtn) nextBtn.addEventListener("click", () => scrollByCard(1));

// Formulario de contacto -> /api/contacto (llega como mensaje directo a Kosmion)
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("cfMsg");
    const email = document.getElementById("cfEmail").value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = "Ingresa un email válido.";
      msg.className = "quote-form-msg error";
      return;
    }

    const submitBtn = contactForm.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando...";
    msg.textContent = "";
    msg.className = "quote-form-msg";

    try {
      const resp = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: document.getElementById("cfCompany").value.trim(),
          contactName: document.getElementById("cfContact").value.trim(),
          email,
          phone: document.getElementById("cfPhone").value.trim(),
          rut: document.getElementById("cfRut").value.trim(),
          message: document.getElementById("cfMessage").value.trim(),
        }),
      });
      const data = await resp.json();
      if (data.ok) {
        msg.textContent = "¡Gracias! Recibimos tu mensaje, te contactaremos a la brevedad.";
        msg.className = "quote-form-msg success";
        contactForm.reset();
      } else {
        msg.textContent = data.error || "No pudimos enviar tu mensaje.";
        msg.className = "quote-form-msg error";
      }
    } catch {
      msg.textContent = "Error de conexión. Intenta nuevamente.";
      msg.className = "quote-form-msg error";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar mensaje";
    }
  });
}
