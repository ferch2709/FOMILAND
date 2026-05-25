import { formatCurrency } from './currency';

export { formatCurrency };

export const COLORS = {
  slate900: [15, 23, 42],
  slate700: [51, 65, 85],
  slate500: [100, 116, 139],
  slate400: [148, 163, 184],
  slate200: [226, 232, 240],
  slate100: [241, 245, 249],
};

export const LAYOUT = {
  margin: 56,
  pageFormat: 'letter',
  unit: 'pt',
  dividerWidth: 0.5,
};

const FONTS = {
  label: { size: 7, weight: 'bold' },
  meta: { size: 9, weight: 'normal' },
  metaBold: { size: 9, weight: 'bold' },
  body: { size: 10, weight: 'normal' },
  bodyBold: { size: 10, weight: 'bold' },
  heading: { size: 14, weight: 'bold' },
  brand: { size: 22, weight: 'bold' },
  footer: { size: 8, weight: 'normal' },
  footerSmall: { size: 7, weight: 'normal' },
};

const BRAND_NAME = 'Fomiver';
const BRAND_TAGLINE = 'Foami, libros y material didáctico al mayoreo en Veracruz';
const BRAND_LOCATION = 'Veracruz, Ver.';

export function setFill(doc, rgb) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}

export function setDraw(doc, rgb) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}

export function setText(doc, rgb) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

export function applyType(doc, typeKey) {
  const spec = FONTS[typeKey];
  if (!spec) return;
  doc.setFont('helvetica', spec.weight);
  doc.setFontSize(spec.size);
}

export function drawDivider(doc, y, x1, x2, color = COLORS.slate200) {
  setDraw(doc, color);
  doc.setLineWidth(LAYOUT.dividerWidth);
  doc.line(x1, y, x2, y);
}

export function formatDate(dateString) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateString));
}

export function formatDateShort(dateString) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
  }).format(new Date(dateString));
}

export function formatWhatsAppDisplay(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('52')) {
    return `+52 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  if (digits.length === 10) {
    return `+52 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return digits;
}

export function drawLabel(doc, text, x, y, options = {}) {
  applyType(doc, 'label');
  setText(doc, COLORS.slate500);
  doc.text(String(text).toUpperCase(), x, y, options);
}

export function drawHeader({ doc, title, meta, pageWidth }) {
  const { margin } = LAYOUT;
  const dividerY = 148;

  applyType(doc, 'brand');
  setText(doc, COLORS.slate900);
  doc.text(BRAND_NAME, margin, 78);

  applyType(doc, 'meta');
  setText(doc, COLORS.slate500);
  doc.text(BRAND_TAGLINE, margin, 96);

  applyType(doc, 'heading');
  setText(doc, COLORS.slate900);
  doc.text(title, pageWidth - margin, 78, { align: 'right' });

  applyType(doc, 'meta');
  let metaY = 100;
  meta.forEach((row) => {
    setText(doc, COLORS.slate500);
    doc.text(row.label, pageWidth - margin - 130, metaY, { align: 'right' });
    setText(doc, COLORS.slate900);
    doc.text(row.value, pageWidth - margin, metaY, { align: 'right' });
    metaY += 14;
  });

  drawDivider(doc, dividerY, margin, pageWidth - margin);
  return dividerY + 28;
}

export function drawMetaRow({ doc, cells, y, pageWidth }) {
  const { margin } = LAYOUT;
  const contentWidth = pageWidth - margin * 2;
  const columns = Math.max(cells.length, 1);
  const cellWidth = contentWidth / columns;

  let maxLines = 1;
  cells.forEach((cell, index) => {
    const x = margin + cellWidth * index;
    drawLabel(doc, cell.label, x, y);
    applyType(doc, 'body');
    setText(doc, COLORS.slate900);
    const lines = doc.splitTextToSize(String(cell.value || '—'), cellWidth - 12).slice(0, 2);
    lines.forEach((line, i) => {
      doc.text(line, x, y + 14 + i * 12);
    });
    if (lines.length > maxLines) maxLines = lines.length;
  });

  const rowBottom = y + 20 + maxLines * 12;
  drawDivider(doc, rowBottom, margin, pageWidth - margin);
  return rowBottom + 24;
}

export function drawProductsTable({ doc, items, y: startY, pageWidth, pageHeight }) {
  const { margin } = LAYOUT;
  const colX = {
    idx: margin,
    name: margin + 28,
    qty: pageWidth - margin - 210,
    unit: pageWidth - margin - 120,
    sub: pageWidth - margin,
  };
  const nameMaxWidth = colX.qty - colX.name - 24;

  function drawHeaderRow(topY) {
    drawLabel(doc, '#', colX.idx, topY);
    drawLabel(doc, 'Descripción', colX.name, topY);
    drawLabel(doc, 'Cant.', colX.qty, topY, { align: 'center' });
    drawLabel(doc, 'P. Unit.', colX.unit, topY, { align: 'right' });
    drawLabel(doc, 'Subtotal', colX.sub, topY, { align: 'right' });
    drawDivider(doc, topY + 8, margin, pageWidth - margin);
    return topY + 26;
  }

  let y = drawHeaderRow(startY);

  items.forEach((item, index) => {
    applyType(doc, 'bodyBold');
    const nameLines = doc.splitTextToSize(item.nombre_producto, nameMaxWidth).slice(0, 2);
    const rowHeight = Math.max(22, 18 + (nameLines.length - 1) * 12);

    if (y + rowHeight > pageHeight - 140) {
      doc.addPage();
      y = drawHeaderRow(72);
    }

    const baseline = y + 4;

    applyType(doc, 'body');
    setText(doc, COLORS.slate400);
    doc.text(String(index + 1).padStart(2, '0'), colX.idx, baseline);

    applyType(doc, 'bodyBold');
    setText(doc, COLORS.slate900);
    nameLines.forEach((line, i) => {
      doc.text(line, colX.name, baseline + i * 12);
    });

    applyType(doc, 'body');
    setText(doc, COLORS.slate700);
    doc.text(String(item.quantity), colX.qty, baseline, { align: 'center' });

    doc.text(formatCurrency(item.unitPrice), colX.unit, baseline, { align: 'right' });

    applyType(doc, 'bodyBold');
    setText(doc, COLORS.slate900);
    doc.text(formatCurrency(item.subtotal), colX.sub, baseline, { align: 'right' });

    y += rowHeight;
  });

  return y;
}

export function drawTotalsBlock({ doc, rows, y: startY, pageWidth }) {
  const { margin } = LAYOUT;
  const blockWidth = 260;
  const xLabel = pageWidth - margin - blockWidth;
  const xValue = pageWidth - margin;

  drawDivider(doc, startY, xLabel, xValue);
  let y = startY + 22;

  rows.forEach((row) => {
    if (row.emphasize) {
      applyType(doc, 'heading');
      setText(doc, COLORS.slate900);
      doc.text(row.label, xLabel, y);
      doc.text(row.value, xValue, y, { align: 'right' });
      y += 22;
    } else {
      applyType(doc, 'meta');
      setText(doc, COLORS.slate500);
      doc.text(row.label, xLabel, y);
      applyType(doc, 'bodyBold');
      setText(doc, COLORS.slate900);
      doc.text(row.value, xValue, y, { align: 'right' });
      y += 16;
    }
  });

  return y + 4;
}

export function drawFooter({ doc, pageWidth, pageHeight, whatsappNumber, disclaimer }) {
  const { margin } = LAYOUT;
  const footerY = pageHeight - 72;

  drawDivider(doc, footerY, margin, pageWidth - margin);

  applyType(doc, 'footer');
  setText(doc, COLORS.slate500);
  const whatsappLabel = whatsappNumber
    ? `WhatsApp ${formatWhatsAppDisplay(whatsappNumber)}`
    : 'WhatsApp disponible en fomiver.com';
  doc.text(`${BRAND_NAME} · ${whatsappLabel} · ${BRAND_LOCATION}`, pageWidth / 2, footerY + 18, {
    align: 'center',
  });

  if (disclaimer) {
    applyType(doc, 'footerSmall');
    setText(doc, COLORS.slate400);
    doc.text(disclaimer, pageWidth / 2, footerY + 32, { align: 'center' });
  }
}
