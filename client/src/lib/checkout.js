import { downloadRemisionPdf } from './remisionPdf';
import { formatCurrency } from './pdfTheme';

const CART_STORAGE_KEY = 'fomistock.catalog.cart';
const LEGACY_CHECKOUT_NOTE_STORAGE_KEY = 'fomistock.catalog.checkout-note';
const FOLIO_STORAGE_KEY = 'fomistock.catalog.checkout-folio';

if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(LEGACY_CHECKOUT_NOTE_STORAGE_KEY);
  } catch {
    // ignore — localStorage may be disabled
  }
}
const WHATSAPP_NUMBER = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');

function isBrowser() {
  return typeof window !== 'undefined';
}

function safeParse(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function formatDateForDisplay(date) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatDateStamp(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

function getNextLocalFolio(date) {
  if (!isBrowser()) {
    return `COT-${formatDateStamp(date)}-001`;
  }

  const stored = safeParse(window.localStorage.getItem(FOLIO_STORAGE_KEY), null);
  const stamp = formatDateStamp(date);
  const counter = stored?.stamp === stamp ? Number(stored.counter || 0) + 1 : 1;

  window.localStorage.setItem(
    FOLIO_STORAGE_KEY,
    JSON.stringify({
      stamp,
      counter,
    }),
  );

  return `COT-${stamp}-${String(counter).padStart(3, '0')}`;
}

function normalizeStoredItem(item) {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const id = Number(item.id_producto);
  const quantity = Math.max(1, Number(item.quantity) || 0);
  const stock = Math.max(Number(item.stock) || 0, 0);

  if (!Number.isInteger(id) || stock === 0) {
    return null;
  }

  return {
    ...item,
    id_producto: id,
    quantity: Math.min(quantity, stock),
    stock,
    precio: Number(item.precio) || 0,
  };
}

export function loadStoredCartItems() {
  if (!isBrowser()) {
    return [];
  }

  const raw = window.localStorage.getItem(CART_STORAGE_KEY);
  const parsed = safeParse(raw, []);

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.map(normalizeStoredItem).filter(Boolean);
}

export function saveStoredCartItems(items) {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

export function createCheckoutPayload({
  items,
  customerId = null,
  customerEmail = '',
  customerDisplayName = '',
  customerPhone = '',
  customerSchool = '',
}) {
  const generatedDate = new Date();
  const normalizedItems = items.map((item) => {
    const quantity = Math.max(Number(item.quantity) || 0, 0);
    const unitPrice = Number(item.precio) || 0;

    return {
      id_producto: item.id_producto,
      nombre_producto: item.nombre_producto,
      imagen_url: item.imagen_url ?? null,
      quantity,
      unitPrice,
      subtotal: quantity * unitPrice,
    };
  });

  const total = normalizedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totalItems = normalizedItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    folio: getNextLocalFolio(generatedDate),
    generatedAt: generatedDate.toISOString(),
    generatedAtLabel: formatDateForDisplay(generatedDate),
    customerId: customerId || null,
    customerEmail: customerEmail.trim() || null,
    customerDisplayName: customerDisplayName.trim() || null,
    customerPhone: customerPhone.trim() || null,
    customerSchool: customerSchool.trim() || null,
    items: normalizedItems,
    total,
    totalItems,
    whatsappNumber: WHATSAPP_NUMBER,
  };
}

export function buildCheckoutMessage(payload) {
  const lines = [
    'Hola, quiero cotizar los siguientes productos de FomiStock:',
    '',
    `Folio: ${payload.folio}`,
    `Fecha: ${payload.generatedAtLabel}`,
  ];

  if (payload.customerDisplayName) {
    lines.push(`Cliente: ${payload.customerDisplayName}`);
  } else if (payload.customerEmail) {
    lines.push(`Correo: ${payload.customerEmail}`);
  }
  if (payload.customerPhone) {
    lines.push(`Telefono: ${payload.customerPhone}`);
  }
  if (payload.customerSchool) {
    lines.push(`Escuela: ${payload.customerSchool}`);
  }

  lines.push('', 'Productos:');

  payload.items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.nombre_producto}`,
      `   Cantidad: ${item.quantity}`,
      `   Precio unitario: ${formatCurrency(item.unitPrice)}`,
      `   Subtotal: ${formatCurrency(item.subtotal)}`,
    );
  });

  lines.push('', `Total estimado: ${formatCurrency(payload.total)}`);
  lines.push('', 'Quedo al pendiente para definir pago y entrega por este medio.');

  return lines.join('\n');
}

export function buildWhatsAppUrl(payload) {
  if (!payload.whatsappNumber) {
    return null;
  }

  return `https://wa.me/${payload.whatsappNumber}?text=${encodeURIComponent(buildCheckoutMessage(payload))}`;
}

function payloadToVenta(payload) {
  return {
    folio: payload.folio,
    fecha: payload.generatedAt,
    cliente: {
      nombre: payload.customerDisplayName || 'Público general',
      email: payload.customerEmail || '',
      escuela: payload.customerSchool || '',
      telefono: payload.customerPhone || '',
    },
    cliente_nombre: payload.customerDisplayName || 'Público general',
    cliente_email: payload.customerEmail || '',
    cliente_escuela: payload.customerSchool || '',
    cliente_telefono: payload.customerPhone || '',
    productos: payload.items.map((item) => ({
      cantidad: item.quantity,
      p_unitario_venta: item.unitPrice,
      nombre_producto: item.nombre_producto,
      producto: { imagen_url: item.imagen_url ?? null },
    })),
  };
}

export async function downloadCheckoutPdf(payload) {
  await downloadRemisionPdf(payloadToVenta(payload), `cotizacion-${payload.folio}.pdf`);
}

export async function sendCheckoutViaWhatsApp(payload) {
  await downloadCheckoutPdf(payload);

  if (payload.whatsappNumber) {
    const message = 'Hola, le envío mi cotización en el archivo adjunto.';
    const url = `https://wa.me/${payload.whatsappNumber}?text=${encodeURIComponent(message)}`;
    setTimeout(() => window.open(url, '_blank', 'noopener,noreferrer'), 800);
  }
}

export function getWhatsappAvailability() {
  return Boolean(WHATSAPP_NUMBER);
}

export function getCheckoutSummary(items) {
  const total = items.reduce((sum, item) => sum + Number(item.precio || 0) * item.quantity, 0);
  const distinctProducts = items.length;
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    total,
    distinctProducts,
    totalItems,
  };
}
