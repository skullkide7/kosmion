const fs = require("fs");
const { Resend } = require("resend");

function getClient() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error(
      "Falta RESEND_API_KEY en el entorno. Define la variable en cotizador/.env (ver .env.example) antes de enviar correos."
    );
  }
  return new Resend(process.env.RESEND_API_KEY);
}

async function sendQuoteEmail(quote, pdfPath) {
  const resend = getClient();
  const pdfBuffer = fs.readFileSync(pdfPath);
  const from = process.env.QUOTE_FROM_EMAIL || "Kosmion <cotizaciones@kosmion.cl>";

  const itemsLine =
    quote.items.length === 1
      ? `para <strong>${escapeHtml(quote.items[0].description)}</strong>`
      : `para los ${quote.items.length} productos de su carrito de cotización`;

  return resend.emails.send({
    from,
    to: quote.client.email,
    subject: `Cotización N° ${quote.number} — Kosmion`,
    html: `
      <p>Estimado(a) ${escapeHtml(quote.client.contactName || quote.client.name)},</p>
      <p>Adjuntamos la cotización N° ${quote.number} solicitada ${itemsLine}.</p>
      <p>Cualquier consulta, quedamos atentos.</p>
      <p>Saludos,<br/>${quote.company.salesperson.name}<br/>Kosmion</p>
    `,
    attachments: [
      {
        filename: `Cotizacion-Kosmion-${quote.number}.pdf`,
        content: pdfBuffer.toString("base64"),
      },
    ],
  });
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Mensaje del formulario de contacto del sitio -> llega directo a la
// casilla del vendedor (company.salesperson.email), con reply-to al
// email de quien escribió, para poder responder directamente.
async function sendContactEmail({ name, contactName, email, phone, rut, message }, company) {
  const resend = getClient();
  const from = process.env.QUOTE_FROM_EMAIL || "Kosmion <cotizaciones@kosmion.cl>";

  return resend.emails.send({
    from,
    to: company.salesperson.email,
    replyTo: email,
    subject: `Nuevo contacto desde kosmion.cl — ${name || contactName || email}`,
    html: `
      <p>Nuevo mensaje de contacto desde el sitio web:</p>
      <ul>
        <li><strong>Empresa:</strong> ${escapeHtml(name) || "-"}</li>
        <li><strong>Contacto:</strong> ${escapeHtml(contactName) || "-"}</li>
        <li><strong>Email:</strong> ${escapeHtml(email)}</li>
        <li><strong>Teléfono:</strong> ${escapeHtml(phone) || "-"}</li>
        <li><strong>Rut:</strong> ${escapeHtml(rut) || "-"}</li>
      </ul>
      <p><strong>Mensaje:</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, "<br/>") || "(sin mensaje)"}</p>
    `,
  });
}

module.exports = { sendQuoteEmail, sendContactEmail };
