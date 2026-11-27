// Datos de Kosmion usados en toda cotización generada.
const path = require("path");

module.exports = {
  legalName: "KOSMION INDUSTRIAL TECH SUPPLY SpA",
  rut: "78.564.902-8",
  giro: "Adquirir, enajenar, importar, exportar, distribuir, promocionar, distribuir y comercializar todo tipo de bienes, productos, o servicios",
  tagline: "INGENIO + INGENIERÍA INDUSTRIAL",
  address: "Antofagasta, Chile",
  phone: "+56 9 9574 7755",
  email: "contacto@kosmion.cl",
  website: "https://kosmion.cl",
  logoPath: path.join(__dirname, "..", "..", "assets", "kosmion-logo.png"),

  // Datos bancarios provisorios (reutilizados de Feralon a pedido, mientras
  // Kosmion abre sus propias cuentas). Reemplazar cuando existan las reales.
  bank: {
    main: { label: "Cuenta principal", bankName: "Banco Santander", accountType: "Cta. Corriente CLP", accountNumber: "000099199849" },
    secondary: { label: "Cuenta secundaria", bankName: "Banco Estado", accountType: "Cta. Vista CLP", accountNumber: "52970296280", note: "Límite 1.000 UF*" },
    usd: { label: "Cuenta dólares", bankName: "Banco Santander", accountType: "Cta. Corriente USD", accountNumber: "005106582990", note: "Swift code: BSCHCLRM" },
  },

  salesperson: {
    name: "Eduardo Castro",
    email: "ecastro@kosmion.cl",
    phone: "+56 9 9574 7755",
  },

  // Notas estándar de cotización. "deliveryTime" NO se usa como default real:
  // cada producto trae su propio tiempo de entrega (ver products-data.js);
  // este valor es solo un resguardo por si un producto no lo especifica.
  defaultTerms: {
    packaging: "Caja",
    paymentConditions: "50% al iniciar y 50% antes de la entrega",
    deliveryTime: "Según ficha del producto",
    deliveryTerms: "Despacho a domicilio o retiro en bodega",
    additionalConditions: "Entrega según indicación del cliente",
    warranty: "30 días contra defectos de fabricación",
    validityDays: 30,
  },

  ivaRate: 0.19,
};
