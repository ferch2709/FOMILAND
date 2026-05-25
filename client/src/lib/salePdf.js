import {
  LAYOUT,
  COLORS,
  applyType,
  setText,
  drawDivider,
  drawHeader,
  drawMetaRow,
  drawProductsTable,
  drawTotalsBlock,
  drawFooter,
  drawLabel,
  formatCurrency,
  formatDate,
  formatDateShort,
} from './pdfTheme';
import { formatMxPhone } from './phone';

async function loadImageAsDataUrl(url) {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

const WHATSAPP_NUMBER = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');

export async function downloadSalePdf(venta) {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc = new JsPDF({ unit: LAYOUT.unit, format: LAYOUT.pageFormat });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const folio = `VTA-${String(venta.id_venta).padStart(4, '0')}`;

  let y = drawHeader({
    doc,
    title: 'Comprobante de venta',
    meta: [
      { label: 'Folio', value: folio },
      { label: 'Fecha', value: formatDate(venta.fecha) },
    ],
    pageWidth,
  });

  const tipoPago = venta.tipo_pago === 'C' ? 'Contado' : 'Crédito';
  const cells = [{ label: 'Cliente', value: venta.cliente?.nombre ?? 'Sin nombre' }];
  if (venta.cliente?.telefono) {
    cells.push({ label: 'Contacto', value: formatMxPhone(venta.cliente.telefono) });
  }
  cells.push({ label: 'Tipo de pago', value: tipoPago });

  y = drawMetaRow({ doc, cells, y, pageWidth });

  const items = venta.productos.map((item) => ({
    nombre_producto: item.nombre_producto,
    quantity: item.cantidad,
    unitPrice: item.p_unitario_venta,
    subtotal: item.cantidad * item.p_unitario_venta,
  }));

  y = drawProductsTable({ doc, items, y, pageWidth, pageHeight }) + 24;

  y = drawTotalsBlock({
    doc,
    rows: [
      { label: 'Subtotal', value: formatCurrency(venta.total) },
      { label: 'Total', value: formatCurrency(venta.total), emphasize: true },
    ],
    y,
    pageWidth,
  });

  if (venta.tipo_pago === 'A' && venta.abonos?.length > 0) {
    y += 24;

    if (y + 96 > pageHeight - 120) {
      doc.addPage();
      y = 72;
    }

    drawLabel(doc, 'Abonos registrados', LAYOUT.margin, y);
    drawDivider(doc, y + 8, LAYOUT.margin, pageWidth - LAYOUT.margin);
    y += 26;

    applyType(doc, 'body');
    venta.abonos.forEach((abono) => {
      setText(doc, COLORS.slate500);
      doc.text(formatDateShort(abono.fecha), LAYOUT.margin, y);
      applyType(doc, 'bodyBold');
      setText(doc, COLORS.slate900);
      doc.text(formatCurrency(abono.monto_abonado), pageWidth - LAYOUT.margin, y, {
        align: 'right',
      });
      applyType(doc, 'body');
      y += 16;
    });

    y += 12;
    drawTotalsBlock({
      doc,
      rows: [
        {
          label: 'Saldo pendiente',
          value: formatCurrency(venta.saldo_pendiente),
          emphasize: true,
        },
      ],
      y,
      pageWidth,
    });
  }

  drawFooter({
    doc,
    pageWidth,
    pageHeight,
    whatsappNumber: WHATSAPP_NUMBER,
    disclaimer: 'Documento informativo. Pago y entrega se acuerdan por este medio.',
  });

  doc.save(`venta-${folio}.pdf`);
}

export async function downloadCotizacionPdf({ cliente, productos }) {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc = new JsPDF({ unit: LAYOUT.unit, format: LAYOUT.pageFormat });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const now = new Date();
  const folio = `COT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

  let y = drawHeader({
    doc,
    title: 'Cotización',
    meta: [
      { label: 'Folio', value: folio },
      { label: 'Fecha', value: formatDate(now.toISOString()) },
    ],
    pageWidth,
  });

  const cells = [];
  if (cliente?.nombre) {
    cells.push({ label: 'Cliente', value: cliente.nombre });
  }
  if (cliente?.telefono) {
    cells.push({ label: 'Contacto', value: formatMxPhone(cliente.telefono) });
  }
  cells.push({ label: 'Tipo de pago', value: 'Por definir' });

  if (cells.length > 0) {
    y = drawMetaRow({ doc, cells, y, pageWidth });
  }

  const total = productos.reduce((sum, p) => sum + p.precio * p.cantidad, 0);

  const items = productos.map((p) => ({
    nombre_producto: p.nombre_producto,
    quantity: p.cantidad,
    unitPrice: p.precio,
    subtotal: p.precio * p.cantidad,
  }));

  y = drawProductsTable({ doc, items, y, pageWidth, pageHeight }) + 24;

  drawTotalsBlock({
    doc,
    rows: [
      { label: 'Subtotal', value: formatCurrency(total) },
      { label: 'Total', value: formatCurrency(total), emphasize: true },
    ],
    y,
    pageWidth,
  });

  drawFooter({
    doc,
    pageWidth,
    pageHeight,
    whatsappNumber: WHATSAPP_NUMBER,
    disclaimer: 'Cotización informativa. Precios y disponibilidad sujetos a cambio.',
  });

  doc.save(`cotizacion-${folio}.pdf`);
}

export { loadImageAsDataUrl };
