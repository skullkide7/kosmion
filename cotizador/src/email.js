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
      ? `para <strong>${quote.items[0].description}</strong>`
      : `para los ${quote.items.length} productos de su carrito de cotización`;

  return resend.emails.send({
    from,
    to: quote.client.email,
    subject: `Cotización N° ${quote.number} — Kosmion`,
    html: `
      <p>Estimado(a) ${quote.client.contactName || quote.client.name},</p>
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

module.exports = { sendQuoteEmail };
