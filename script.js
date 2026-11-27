// Product catalog carousel (data-driven: edit products-data.js to update)
const CLP = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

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
  const meta = CONCEPT_META[p.concept];
  const discountPct = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : null;
  return `
    <a class="product-card" href="/${p.concept}/${productSlug(p)}">
      <div class="product-photo concept-${p.concept}">
        <span class="letter-badge">${p.letter}</span>
        <svg class="icon"><use href="#${meta.icon}"/></svg>
      </div>
      <span class="product-concept-tag">${meta.label}</span>
      <h4>Producto ${p.letter} · ${p.title}</h4>
      <p class="product-desc">${p.description}</p>
      <div class="product-stars">
        ${renderStars(p.rating)}
        <span class="count">${p.rating.toFixed(1)} (${p.reviews})</span>
      </div>
      <div class="product-price-row">
        <span class="now">${CLP.format(p.price)}</span>
        ${p.originalPrice ? `<span class="was">${CLP.format(p.originalPrice)}</span><span class="off">-${discountPct}%</span>` : ""}
      </div>
    </a>
  `;
}

const productTrack = document.getElementById("productTrack");
if (productTrack && typeof PRODUCTS !== "undefined") {
  const cardsHtml = PRODUCTS.map(renderProductCard).join("");
  // Duplicated once so the CSS loop (translateX(-50%)) is seamless.
  productTrack.innerHTML = cardsHtml + cardsHtml;
}

// Category cards on the homepage (data-driven from CONCEPT_META)
const categoryGrid = document.getElementById("categoryGrid");
if (categoryGrid && typeof CONCEPT_META !== "undefined") {
  categoryGrid.innerHTML = Object.keys(CONCEPT_META).map((slug) => {
    const meta = CONCEPT_META[slug];
    return `
      <a class="service-card" href="/${slug}">
        <div class="service-icon concept-${slug}"><svg class="icon"><use href="#${meta.icon}"/></svg></div>
        <h3>${meta.label}</h3>
        <p>${meta.description}</p>
        <span class="cta">Ver productos <svg class="icon"><use href="#i-arrow"/></svg></span>
      </a>
    `;
  }).join("");
}

// Mobile nav toggle
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("is-open");
    navLinks.style.display = isOpen ? "flex" : "";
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
