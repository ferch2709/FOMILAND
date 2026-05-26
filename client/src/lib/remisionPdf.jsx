import React from 'react';
import { Document, Page, View, Text, Image, StyleSheet, pdf } from '@react-pdf/renderer';
import { formatMxPhone } from './phone';

const BLUE = '#522A8C';
const LIGHT_BLUE = '#DDDCF3';
const BORDER = '#d2d7e1';
const LABEL = '#505064';
const DARK = '#0f172a';

const s = StyleSheet.create({
  page: {
    padding: 28,
    backgroundColor: 'white',
    fontFamily: 'Helvetica',
    color: DARK,
    fontSize: 8,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BLUE,
    paddingTop: 7,
    paddingBottom: 7,
    paddingLeft: 10,
    paddingRight: 10,
    marginBottom: 10,
  },
  headerTitle: { fontSize: 11.5, fontWeight: 'bold', color: 'white', letterSpacing: 0.3 },
  folioBox: {
    backgroundColor: 'white',
    color: DARK,
    fontSize: 8,
    fontWeight: 'bold',
    paddingTop: 3,
    paddingBottom: 3,
    paddingLeft: 10,
    paddingRight: 10,
    minWidth: 80,
    textAlign: 'center',
  },

  // Fields
  fieldRow: { flexDirection: 'row', marginBottom: 8 },
  fieldCell: { flex: 1 },
  fieldCellRight: { flex: 1, marginLeft: 12 },
  fieldLabel: {
    fontSize: 6,
    fontWeight: 'bold',
    color: LABEL,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 3,
  },
  fieldValue: {
    fontSize: 8,
    paddingBottom: 3,
    minHeight: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
    borderBottomStyle: 'solid',
  },

  // Date
  dateRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10 },
  dateBox: {
    borderWidth: 0.5,
    borderColor: BORDER,
    borderStyle: 'solid',
    width: 32,
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 3,
    marginLeft: 3,
  },
  dateLabel: { fontSize: 5.5, fontWeight: 'bold', color: LABEL },
  dateVal: { fontSize: 9, fontWeight: 'bold', marginTop: 1 },

  // Table
  table: { borderWidth: 0.5, borderColor: BORDER, borderStyle: 'solid', marginBottom: 10 },
  tableHeaderRow: { flexDirection: 'row', backgroundColor: LIGHT_BLUE },
  th: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: LABEL,
    textTransform: 'uppercase',
    paddingTop: 5,
    paddingBottom: 5,
    paddingLeft: 6,
    paddingRight: 6,
  },
  thCenter: { textAlign: 'center' },
  thRight: { textAlign: 'right' },
  tableRow: {
    flexDirection: 'row',
    borderTopWidth: 0.4,
    borderTopColor: BORDER,
    borderTopStyle: 'solid',
  },
  td: { paddingTop: 8, paddingBottom: 8, paddingLeft: 6, paddingRight: 6, fontSize: 8 },
  colCant: { width: 32, fontWeight: 'bold', fontSize: 8, textAlign: 'center' },
  colArt: { flex: 1 },
  colPrecio: { width: 58, textAlign: 'right', fontSize: 7.5, color: LABEL },
  colImporte: { width: 66, textAlign: 'right', fontWeight: 'bold' },
  colBorder: { borderRightWidth: 0.4, borderRightColor: BORDER, borderRightStyle: 'solid' },

  // Cantidad con letra (below table)
  letraSection: {
    marginBottom: 12,
    paddingTop: 6,
    paddingBottom: 6,
    borderTopWidth: 0.5,
    borderTopColor: BORDER,
    borderTopStyle: 'solid',
  },
  letraLabel: {
    fontSize: 6,
    fontWeight: 'bold',
    color: LABEL,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 3,
  },
  letraText: { fontSize: 8 },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  totalBox: { borderWidth: 0.5, borderColor: BORDER, borderStyle: 'solid', width: 160 },
  totalBoxHeader: {
    backgroundColor: LIGHT_BLUE,
    fontSize: 6.5,
    fontWeight: 'bold',
    color: LABEL,
    textAlign: 'center',
    paddingTop: 5,
    paddingBottom: 5,
  },
  totalVal: {
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingTop: 10,
    paddingBottom: 10,
    paddingLeft: 8,
    paddingRight: 8,
  },
  totalMxn: { fontSize: 8, fontWeight: 'normal', color: LABEL },
});

function intToWords(n) {
  if (n === 0) return 'cero';
  const ONES = [
    '',
    'un',
    'dos',
    'tres',
    'cuatro',
    'cinco',
    'seis',
    'siete',
    'ocho',
    'nueve',
    'diez',
    'once',
    'doce',
    'trece',
    'catorce',
    'quince',
    'dieciséis',
    'diecisiete',
    'dieciocho',
    'diecinueve',
    'veinte',
  ];
  const TENS = [
    '',
    'diez',
    'veinte',
    'treinta',
    'cuarenta',
    'cincuenta',
    'sesenta',
    'setenta',
    'ochenta',
    'noventa',
  ];
  const HUNDREDS = [
    '',
    'ciento',
    'doscientos',
    'trescientos',
    'cuatrocientos',
    'quinientos',
    'seiscientos',
    'setecientos',
    'ochocientos',
    'novecientos',
  ];
  if (n <= 20) return ONES[n];
  if (n < 30) return n === 21 ? 'veintiún' : `veinti${ONES[n - 20]}`;
  if (n < 100) {
    const [t, o] = [Math.floor(n / 10), n % 10];
    return `${TENS[t]}${o ? ` y ${ONES[o]}` : ''}`;
  }
  if (n === 100) return 'cien';
  if (n < 1000) {
    const [h, r] = [Math.floor(n / 100), n % 100];
    return `${HUNDREDS[h]}${r ? ` ${intToWords(r)}` : ''}`;
  }
  if (n < 2000) {
    const r = n % 1000;
    return `mil${r ? ` ${intToWords(r)}` : ''}`;
  }
  if (n < 1000000) {
    const [t, r] = [Math.floor(n / 1000), n % 1000];
    return `${intToWords(t)} mil${r ? ` ${intToWords(r)}` : ''}`;
  }
  const [m, r] = [Math.floor(n / 1000000), n % 1000000];
  return `${intToWords(m)}${m === 1 ? ' millón' : ' millones'}${r ? ` ${intToWords(r)}` : ''}`;
}

function cantidadEnLetra(amount) {
  const [pesos, centavos = '00'] = amount.toFixed(2).split('.');
  return `${intToWords(parseInt(pesos, 10)).toUpperCase()} PESOS ${centavos.slice(0, 2)}/100 M.N.`;
}

function DateBox({ label, value }) {
  return (
    <View style={s.dateBox}>
      <Text style={s.dateLabel}>{label}</Text>
      <Text style={s.dateVal}>{value}</Text>
    </View>
  );
}

function Field({ label, value, right }) {
  const displayValue = value === undefined || value === null || value === '' ? '—' : String(value);

  return (
    <View style={right ? s.fieldCellRight : s.fieldCell}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Text style={s.fieldValue}>{displayValue}</Text>
    </View>
  );
}

function ProductRow({ item, imageSrc }) {
  const importe = Number(item.cantidad) * Number(item.p_unitario_venta);
  const nombre = item.nombre_producto || item.producto?.nombre_producto || '';
  return (
    <View style={s.tableRow} wrap={false}>
      <Text style={[s.td, s.colCant, s.colBorder]}>{String(item.cantidad)}</Text>
      <View style={[s.td, s.colArt, s.colBorder, { flexDirection: 'row', alignItems: 'center' }]}>
        {imageSrc ? (
          <Image
            src={imageSrc}
            style={{
              width: 24,
              height: 24,
              objectFit: 'cover',
              borderRadius: 2,
              marginRight: 6,
              flexShrink: 0,
            }}
          />
        ) : (
          <View
            style={{
              width: 24,
              height: 24,
              backgroundColor: '#f0f2f5',
              borderRadius: 2,
              marginRight: 6,
              flexShrink: 0,
            }}
          />
        )}
        <Text style={{ fontSize: 8 }}>{nombre}</Text>
      </View>
      <Text style={[s.td, s.colPrecio, s.colBorder]}>
        ${Number(item.p_unitario_venta).toFixed(2)}
      </Text>
      <Text style={[s.td, s.colImporte]}>${importe.toFixed(2)}</Text>
    </View>
  );
}

// Base height: padding(56) + header(38) + 2 fieldRows(72) + dateRow(35) +
// tableHeader(18) + tableMargin(10) + letraSection(45) + footer(174) ≈ 448pt
const PAGE_WIDTH = 396;
const BASE_HEIGHT = 450;
const ROW_HEIGHT = 42; // paddingTop(9) + img(24) + paddingBottom(9)
const MIN_HEIGHT = 510;

function calcPageHeight(numProducts) {
  return Math.max(MIN_HEIGHT, BASE_HEIGHT + numProducts * ROW_HEIGHT);
}

function RemisionDocument({ venta, selloDataUrl, imageDataUrls }) {
  const folio = venta.folio ?? String(venta.id_venta).padStart(4, '0');
  const fechaParts = new Intl.DateTimeFormat('es-MX', {
    timeZone: 'America/Mexico_City',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date(venta.fecha));
  const dia = fechaParts.find((p) => p.type === 'day').value;
  const mes = fechaParts.find((p) => p.type === 'month').value;
  const año = fechaParts.find((p) => p.type === 'year').value;
  const cliente = venta.cliente ?? {};
  const clienteNombre = cliente.nombre ?? venta.cliente_nombre ?? venta.nombre_cliente ?? '';
  const clienteEmail = cliente.email ?? venta.cliente_email ?? venta.email ?? '';
  const clienteEscuela =
    cliente.escuela ?? venta.cliente_escuela ?? venta.escuela ?? venta.escuela_cliente ?? '';
  const clienteTelefono =
    cliente.telefono ?? venta.cliente_telefono ?? venta.telefono ?? venta.telefono_cliente ?? '';
  const clienteTelefonoDisplay = formatMxPhone(clienteTelefono) || clienteTelefono;
  const total = venta.productos.reduce(
    (sum, item) => sum + Number(item.cantidad) * Number(item.p_unitario_venta),
    0,
  );
  const pageHeight = calcPageHeight(venta.productos.length);

  return (
    <Document>
      <Page size={[PAGE_WIDTH, pageHeight]} style={s.page}>
        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>NOTA DE REMISIÓN</Text>
          <Text style={s.folioBox}>N° {folio}</Text>
        </View>

        {/* Nombre / Escuela */}
        <View style={s.fieldRow}>
          <Field label="NOMBRE" value={clienteNombre} />
          <Field label="ESCUELA" value={clienteEscuela} right />
        </View>

        {/* Correo / Tel */}
        <View style={s.fieldRow}>
          <Field label="CORREO" value={clienteEmail} />
          <Field label="TEL." value={clienteTelefonoDisplay} right />
        </View>

        {/* Fecha */}
        <View style={s.dateRow}>
          <DateBox label="DÍA" value={dia} />
          <DateBox label="MES" value={mes} />
          <DateBox label="AÑO" value={año} />
        </View>

        {/* Tabla de productos */}
        <View style={s.table}>
          <View style={s.tableHeaderRow}>
            <Text style={[s.th, s.colCant, s.colBorder, s.thCenter]}>Cant.</Text>
            <Text style={[s.th, s.colArt, s.colBorder]}>Artículo</Text>
            <Text style={[s.th, s.colPrecio, s.colBorder, s.thRight]}>P. Unit.</Text>
            <Text style={[s.th, s.colImporte, s.thRight]}>Importe</Text>
          </View>
          {venta.productos.map((item, i) => (
            <ProductRow key={i} item={item} imageSrc={imageDataUrls[i]} />
          ))}
        </View>

        {/* Cantidad con letra */}
        <View style={s.letraSection}>
          <Text style={s.letraLabel}>Cantidad con letra</Text>
          <Text style={s.letraText}>{cantidadEnLetra(total)}</Text>
        </View>

        {/* Footer: sello | total */}
        <View style={s.footer} wrap={false}>
          <View style={{ width: 160, height: 160, flexShrink: 0 }}>
            {selloDataUrl ? (
              <Image src={selloDataUrl} style={{ width: 160, height: 160, objectFit: 'contain' }} />
            ) : null}
          </View>
          <View style={s.totalBox}>
            <Text style={s.totalBoxHeader}>TOTAL</Text>
            <Text style={s.totalVal}>
              ${total.toFixed(2)} <Text style={s.totalMxn}>MXN</Text>
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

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

function resolveProductImageUrl(item) {
  return item?.producto?.imagen_url ?? item?.imagen_url ?? item?.producto?.imagen ?? item?.imagen ?? null;
}

export async function buildRemisionPdfBlob(venta) {
  const [imageDataUrls, selloDataUrl] = await Promise.all([
    Promise.all(venta.productos.map((item) => loadImageAsDataUrl(resolveProductImageUrl(item)))),
    loadImageAsDataUrl('/sello.png'),
  ]);

  return pdf(
    <RemisionDocument venta={venta} selloDataUrl={selloDataUrl} imageDataUrls={imageDataUrls} />,
  ).toBlob();
}

export async function downloadRemisionPdf(venta, fileName) {
  if (!venta?.productos?.length) return;

  const folio = venta.folio ?? String(venta.id_venta).padStart(4, '0');
  const blob = await buildRemisionPdfBlob(venta);

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName ?? `NotaRemision-${folio}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
