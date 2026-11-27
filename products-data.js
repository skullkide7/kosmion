// Catálogo de ejemplo Kosmion — edítalo a mano cuando quieras actualizar
// productos, precios o conceptos. No requiere build ni base de datos.
//
// concept: "electricidad" | "hardware-ia" | "software" | "sensores" | "baterias"
// deliveryTime: tiempo de entrega propio de ESTE producto (varía por producto:
// stock, fabricación a medida, etc.). Lo usan tanto la ficha del producto en
// el sitio como la cotización generada por el cotizador — un solo campo para
// no tener que mantenerlo en dos lugares.

const PRODUCTS = [
  { letter: "A", title: "Tablero de Distribución Modular", concept: "electricidad", description: "Tablero eléctrico modular para salas eléctricas, con barras de cobre y protecciones certificadas.", price: 1290000, originalPrice: 1590000, rating: 4.8, reviews: 34, deliveryTime: "30 días hábiles" },
  { letter: "B", title: "Cámara de Videovigilancia con IA", concept: "hardware-ia", description: "Cámara IP con detección inteligente de objetos y personas, integrable a plataformas de vigilancia.", price: 389000, originalPrice: 459000, rating: 4.6, reviews: 212, deliveryTime: "Entrega inmediata" },
  { letter: "C", title: "Plataforma de Monitoreo Remoto", concept: "software", description: "Software de supervisión en tiempo real para salas eléctricas, climatización y salas BESS.", price: 190000, originalPrice: null, rating: 4.4, reviews: 18, deliveryTime: "Entrega inmediata" },
  { letter: "D", title: "Sensor de Presión Diferencial (DPS)", concept: "sensores", description: "Sensor DPS para control de presurización, con salida 4-20mA y autocalibración.", price: 128000, originalPrice: 149000, rating: 4.7, reviews: 76, deliveryTime: "15 días hábiles" },
  { letter: "E", title: "Módulo de Batería LiFePO4 100kWh", concept: "baterias", description: "Módulo de almacenamiento de energía modular, listo para integrarse a salas BESS.", price: 3890000, originalPrice: 4290000, rating: 4.9, reviews: 9, deliveryTime: "60 días hábiles" },
  { letter: "F", title: "Interruptor Automático Industrial", concept: "electricidad", description: "Interruptor termomagnético de alta capacidad para subestaciones y salas eléctricas.", price: 245000, originalPrice: 289000, rating: 4.5, reviews: 143, deliveryTime: "15 días hábiles" },
  { letter: "G", title: "Gateway IoT Edge", concept: "hardware-ia", description: "Gateway de borde para procesamiento de IA on-site y conectividad de equipos industriales.", price: 560000, originalPrice: null, rating: 4.3, reviews: 27, deliveryTime: "Entrega inmediata" },
  { letter: "H", title: "Licencia de Analítica Predictiva", concept: "software", description: "Modelo de mantenimiento predictivo para climatización y presurización basado en IA.", price: 320000, originalPrice: 420000, rating: 4.6, reviews: 11, deliveryTime: "Entrega inmediata" },
  { letter: "I", title: "Sensor de Temperatura y Humedad", concept: "sensores", description: "Sensor industrial IP65 para salas eléctricas y data centers, con alerta remota.", price: 68000, originalPrice: 85000, rating: 4.4, reviews: 301, deliveryTime: "Entrega inmediata" },
  { letter: "J", title: "UPS Industrial Trifásico", concept: "baterias", description: "Sistema de respaldo ininterrumpido para cargas críticas en salas eléctricas.", price: 2150000, originalPrice: 2490000, rating: 4.7, reviews: 15, deliveryTime: "45 días hábiles" },
  { letter: "K", title: "Barra de Cobre Certificada", concept: "electricidad", description: "Barra de cobre electrolítico para tableros de distribución de alta capacidad.", price: 95000, originalPrice: null, rating: 4.8, reviews: 58, deliveryTime: "15 días hábiles" },
  { letter: "L", title: "Estación de Monitoreo con IA", concept: "hardware-ia", description: "Estación compacta con visión por computador para control de accesos y seguridad perimetral.", price: 780000, originalPrice: 920000, rating: 4.5, reviews: 64, deliveryTime: "30 días hábiles" },
  { letter: "M", title: "Dashboard de Telemetría", concept: "software", description: "Panel web para visualizar en tiempo real el estado de todos tus equipos Kosmion.", price: 150000, originalPrice: 190000, rating: 4.2, reviews: 22, deliveryTime: "Entrega inmediata" },
  { letter: "N", title: "Detector de Humo Industrial", concept: "sensores", description: "Detector óptico de humo para sistemas de extinción con agentes limpios.", price: 112000, originalPrice: 135000, rating: 4.9, reviews: 87, deliveryTime: "15 días hábiles" },
  { letter: "O", title: "Cargador Inteligente de Baterías", concept: "baterias", description: "Cargador con balanceo de celdas para bancos de baterías LiFePO4.", price: 410000, originalPrice: null, rating: 4.3, reviews: 19, deliveryTime: "30 días hábiles" },
  { letter: "P", title: "Panel de Control Modular", concept: "electricidad", description: "Panel de control a medida con HMI integrado para salas eléctricas.", price: 980000, originalPrice: 1150000, rating: 4.6, reviews: 41, deliveryTime: "45 días hábiles" },
  { letter: "Q", title: "Servidor Edge para IA", concept: "hardware-ia", description: "Servidor compacto de borde para ejecutar modelos de IA en vigilancia y climatización.", price: 1450000, originalPrice: 1690000, rating: 4.4, reviews: 8, deliveryTime: "30 días hábiles" },
  { letter: "R", title: "Suite de Ciberseguridad Industrial", concept: "software", description: "Protección y monitoreo de ciberseguridad para redes OT e IT convergentes.", price: 590000, originalPrice: null, rating: 4.1, reviews: 13, deliveryTime: "Entrega inmediata" },
  { letter: "S", title: "Sensor de Vibración Industrial", concept: "sensores", description: "Sensor de vibración para mantenimiento predictivo de equipos HVAC y presurizadores.", price: 139000, originalPrice: 169000, rating: 4.5, reviews: 52, deliveryTime: "15 días hábiles" },
  { letter: "T", title: "Banco de Baterías de Respaldo", concept: "baterias", description: "Banco de respaldo modular para continuidad operacional en salas críticas.", price: 2750000, originalPrice: 3190000, rating: 4.8, reviews: 6, deliveryTime: "60 días hábiles" },
  { letter: "U", title: "Sistema de Puesta a Tierra", concept: "electricidad", description: "Sistema de puesta a tierra certificado para salas eléctricas y subestaciones.", price: 310000, originalPrice: 365000, rating: 4.7, reviews: 29, deliveryTime: "30 días hábiles" },
  { letter: "V", title: "Controlador Inteligente HVAC", concept: "hardware-ia", description: "Controlador con IA para climatización de precisión en salas BESS y data centers.", price: 690000, originalPrice: 790000, rating: 4.6, reviews: 37, deliveryTime: "30 días hábiles" },
  { letter: "W", title: "Licencia de Gestión Energética", concept: "software", description: "Software de optimización y gestión del consumo energético multisede.", price: 275000, originalPrice: 340000, rating: 4.3, reviews: 16, deliveryTime: "Entrega inmediata" },
  { letter: "X", title: "Sensor de Calidad de Aire", concept: "sensores", description: "Monitoreo de calidad de aire y partículas para presurización de salas eléctricas.", price: 98000, originalPrice: null, rating: 4.6, reviews: 44, deliveryTime: "15 días hábiles" },
  { letter: "Y", title: "Sistema BESS Compacto 250kWh", concept: "baterias", description: "Sala BESS compacta lista para usar, modular y escalable hasta 10 MWh+.", price: 5490000, originalPrice: 6290000, rating: 5.0, reviews: 4, deliveryTime: "60 días hábiles" },
  { letter: "Z", title: "Iluminación LED Industrial", concept: "electricidad", description: "Iluminación LED de alta eficiencia para salas eléctricas y naves industriales.", price: 145000, originalPrice: 175000, rating: 4.5, reviews: 98, deliveryTime: "15 días hábiles" },
];

const CONCEPT_META = {
  "electricidad": {
    label: "Electricidad",
    icon: "i-bolt",
    description: "Equipos y componentes eléctricos para instalaciones industriales: tableros de distribución, interruptores automáticos, barras de cobre y sistemas de puesta a tierra, diseñados para alta disponibilidad y seguridad.",
  },
  "hardware-ia": {
    label: "Hardware + IA",
    icon: "i-chip",
    description: "Dispositivos inteligentes con visión por computador y procesamiento en el borde: cámaras, controladores y servidores edge que llevan inteligencia artificial directo a planta.",
  },
  "software": {
    label: "Software",
    icon: "i-code",
    description: "Plataformas y licencias para monitorear, predecir y optimizar: desde dashboards de telemetría hasta analítica predictiva y gestión energética multisede.",
  },
  "sensores": {
    label: "Sensores",
    icon: "i-sensor",
    description: "Instrumentación de precisión para medir presión, temperatura, vibración y calidad del aire, con salidas estándar listas para integrarse a cualquier sistema de control.",
  },
  "baterias": {
    label: "Baterías",
    icon: "i-battery",
    description: "Soluciones de almacenamiento y respaldo de energía: módulos LiFePO4, UPS industriales y sistemas BESS modulares, escalables desde kWh hasta MWh.",
  },
};

// Specs genéricas por concepto, usadas en la ficha de producto mientras
// se cargan las especificaciones reales de cada equipo.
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
};

// Slug de URL del producto, p. ej. "producto-a". Se usa tanto para
// generar los links desde el catálogo como para leerlos de vuelta
// en category.html / product.html.
function productSlug(p) {
  return "producto-" + p.letter.toLowerCase();
}

// Código interno del producto (columna "COD." en las cotizaciones).
// Única implementación: la usan tanto la ficha de producto del sitio
// como la app de cotizador, para que nunca queden desincronizados.
function productCode(p) {
  const index = PRODUCTS.indexOf(p) + 1;
  return "KOS-" + p.letter + String(index).padStart(3, "0");
}

// Busca un producto por categoría + slug (la misma clave que usan las
// URLs /categoria/producto-x). Devuelve undefined si no existe —
// p. ej. si el producto fue eliminado del catálogo.
function findProduct(concept, slug) {
  return PRODUCTS.find((p) => p.concept === concept && productSlug(p) === slug);
}

// Permite que esta misma fuente de datos se use tanto como <script> en
// el navegador (variables globales) como vía require() en Node (app
// de cotizador), sin mantener dos copias del catálogo.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { PRODUCTS, CONCEPT_META, CONCEPT_SPECS, productSlug, productCode, findProduct };
}
