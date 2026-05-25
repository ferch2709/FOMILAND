/**
 * Parser para PDFs generados por FomiStock.
 *
 * Soporta dos formatos:
 *   1. Nota de Remisión (actual, generado por remisionPdf.jsx con @react-pdf/renderer)
 *      Labels: 'NOMBRE', 'CANT.', 'ARTÍCULO', 'P. UNIT.', 'IMPORTE'.
 *      Filas: cantidad | nombre | $precio | $importe (sin "MXN" por fila).
 *
 *   2. Comprobante legacy (pdfTheme.js, ya no en uso pero mantenido por compat)
 *      Labels: 'CLIENTE', 'TIPO DE PAGO', '#', 'DESCRIPCIÓN'.
 *      Filas: '01' | nombre | cantidad | $precio MXN | $subtotal MXN.
 */
import * as pdfjsLib from 'pdfjs-dist';
// eslint-disable-next-line import/no-unresolved
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = `${workerSrc}?v=2`;

async function extractStrings(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pageContents = await Promise.all(
    Array.from({ length: pdf.numPages }, (_, i) =>
      pdf.getPage(i + 1).then((page) => page.getTextContent()),
    ),
  );

  const strings = [];
  for (const content of pageContents) {
    for (const item of content.items) {
      const text = item.str?.trim();
      if (text) strings.push(text);
    }
  }
  return strings;
}

const INT_RE = /^\d+$/;
const ROW_NUM_RE = /^\d{2}$/;
const PRICE_PLAIN_RE = /^\$\d{1,3}(?:,\d{3})*\.\d{2}$/;
const PRICE_MXN_RE = /^\$[\d,.]+\s+MXN$/;
const isPrice = (s) => typeof s === 'string' && (PRICE_PLAIN_RE.test(s) || PRICE_MXN_RE.test(s));

function parseRemisionFormat(strings) {
  const nombreIdx = strings.indexOf('NOMBRE');
  const clienteNombre = nombreIdx >= 0 ? (strings[nombreIdx + 1] ?? null) : null;

  const headerIdx = strings.indexOf('CANT.');
  const productos = [];

  if (headerIdx >= 0) {
    let i = headerIdx + 1;
    // Saltar headers no-numéricos (ARTÍCULO, P. UNIT., IMPORTE) hasta llegar a la primera cantidad
    while (i < strings.length && !INT_RE.test(strings[i])) i += 1;

    while (i < strings.length && INT_RE.test(strings[i])) {
      const cantidad = parseInt(strings[i], 10);
      i += 1;

      // Nombre: todo hasta el primer precio (puede tener números o múltiples tokens)
      const nameTokens = [];
      while (i < strings.length && !isPrice(strings[i])) {
        nameTokens.push(strings[i]);
        i += 1;
      }

      // Saltar precio unitario + importe
      if (isPrice(strings[i])) i += 1;
      if (isPrice(strings[i])) i += 1;

      const nombreProducto = nameTokens.join(' ').trim();
      if (nombreProducto && cantidad > 0) {
        productos.push({ nombre_producto: nombreProducto, cantidad });
      }
    }
  }

  // La Nota de Remisión no incluye tipo de pago — se deja null para no sobreescribir el estado del form.
  return { clienteNombre, tipoPago: null, productos };
}

function parseLegacyComprobante(strings) {
  const clienteIdx = strings.findIndex((s) => s === 'CLIENTE');
  const clienteNombre = clienteIdx >= 0 ? (strings[clienteIdx + 1] ?? null) : null;

  const tipoIdx = strings.findIndex((s) => s === 'TIPO DE PAGO');
  const tipoPagoStr = tipoIdx >= 0 ? strings[tipoIdx + 1] : null;
  const tipoPago = tipoPagoStr === 'Crédito' ? 'A' : 'C';

  const tableStartIdx = strings.findIndex((s) => s === '#');
  const productos = [];

  if (tableStartIdx >= 0) {
    let i = tableStartIdx + 1;
    while (i < strings.length && !ROW_NUM_RE.test(strings[i])) i += 1;

    while (i < strings.length && ROW_NUM_RE.test(strings[i])) {
      i += 1;

      const nameTokens = [];
      while (i < strings.length && !INT_RE.test(strings[i]) && !isPrice(strings[i])) {
        nameTokens.push(strings[i]);
        i += 1;
      }

      const cantidad = parseInt(strings[i] ?? '1', 10);
      if (!Number.isNaN(cantidad)) i += 1;

      if (isPrice(strings[i])) i += 1;
      if (isPrice(strings[i])) i += 1;

      const nombreProducto = nameTokens.join(' ').trim();
      if (nombreProducto && !Number.isNaN(cantidad) && cantidad > 0) {
        productos.push({ nombre_producto: nombreProducto, cantidad });
      }
    }
  }

  return { clienteNombre, tipoPago, productos };
}

/**
 * @param {File} file
 * @returns {{ clienteNombre: string|null, tipoPago: 'C'|'A'|null, productos: {nombre_producto: string, cantidad: number}[] }}
 */
// eslint-disable-next-line import/prefer-default-export
export async function parseSalePdf(file) {
  const strings = await extractStrings(file);

  const isRemision = strings.includes('NOTA DE REMISIÓN') || strings.includes('CANT.');
  return isRemision ? parseRemisionFormat(strings) : parseLegacyComprobante(strings);
}
