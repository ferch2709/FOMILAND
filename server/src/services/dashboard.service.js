const { supabaseAdmin } = require('../config/supabase');

const STOCK_BAJO_UMBRAL = 10;
const CATEGORY_LABELS = { F: 'Foami', L: 'Libros', D: 'Didácticos', M: 'Mandiles' };

// Devuelve 'YYYY-MM-DD' en la zona horaria America/Mexico_City (maneja CST y CDT).
function toIsoDateMx(date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
}

// Devuelve un Date cuyo valor UTC corresponde a la medianoche en Mexico City.
// Prueba offsets CDT (UTC-5) y CST (UTC-6) para manejar el horario de verano.
function startOfDayMx(date = new Date()) {
  const mxDateStr = toIsoDateMx(date);
  for (const h of [5, 6]) {
    const candidate = new Date(`${mxDateStr}T${String(h).padStart(2, '0')}:00:00Z`);
    if (toIsoDateMx(candidate) === mxDateStr) return candidate;
  }
  return new Date(`${mxDateStr}T06:00:00Z`);
}

function addDays(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function fetchVentasRange(fromIso, toIso, extraSelect = 'id_venta, fecha, total, tipo_pago') {
  const { data, error } = await supabaseAdmin
    .from('venta')
    .select(extraSelect)
    .gte('fecha', fromIso)
    .lt('fecha', toIso);
  if (error) throw error;
  return data || [];
}

async function computeSaldoPendienteGlobal(beforeIso = null) {
  // Suma de (total - abonos) para todas las ventas a crédito.
  // Si beforeIso se pasa, solo considera ventas con fecha < beforeIso y abonos
  // con fecha < beforeIso (para calcular el saldo snapshot en un punto pasado).
  let ventasQuery = supabaseAdmin.from('venta').select('id_venta, total').eq('tipo_pago', 'A');
  if (beforeIso) ventasQuery = ventasQuery.lt('fecha', beforeIso);
  const { data: ventas, error: ventasError } = await ventasQuery;
  if (ventasError) throw ventasError;
  if (!ventas || ventas.length === 0) return 0;

  const ventaIds = ventas.map((v) => v.id_venta);
  let abonosQuery = supabaseAdmin
    .from('abonos')
    .select('id_venta, monto_abonado, fecha')
    .in('id_venta', ventaIds);
  if (beforeIso) abonosQuery = abonosQuery.lt('fecha', beforeIso);
  const { data: abonos, error: abonosError } = await abonosQuery;
  if (abonosError) throw abonosError;

  const abonadoPorVenta = new Map();
  for (const abono of abonos || []) {
    abonadoPorVenta.set(
      abono.id_venta,
      (abonadoPorVenta.get(abono.id_venta) || 0) + Number(abono.monto_abonado),
    );
  }

  let saldoTotal = 0;
  for (const venta of ventas) {
    const abonado = abonadoPorVenta.get(venta.id_venta) || 0;
    const saldo = Number(venta.total) - abonado;
    if (saldo > 0) saldoTotal += saldo;
  }
  return saldoTotal;
}

async function getKpis({ days = 30 } = {}) {
  const now = new Date();
  const todayStart = startOfDayMx(now);
  const tomorrowStart = addDays(todayStart, 1);
  const periodStart = addDays(todayStart, -(days - 1));
  const prevPeriodStart = addDays(periodStart, -days);
  const weekAgo = addDays(todayStart, -7);

  const [ventasPeriodo, ventasPrev, productosTotal, stockBajo, saldoActual, saldoHaceSemana] =
    await Promise.all([
      fetchVentasRange(periodStart.toISOString(), tomorrowStart.toISOString(), 'total'),
      fetchVentasRange(prevPeriodStart.toISOString(), periodStart.toISOString(), 'total'),
      supabaseAdmin
        .from('producto')
        .select('id_producto', { count: 'exact', head: true })
        .eq('oculto', false),
      supabaseAdmin
        .from('producto')
        .select('id_producto', { count: 'exact', head: true })
        .eq('oculto', false)
        .lte('stock', STOCK_BAJO_UMBRAL),
      computeSaldoPendienteGlobal(),
      computeSaldoPendienteGlobal(weekAgo.toISOString()),
    ]);

  if (productosTotal.error) throw productosTotal.error;
  if (stockBajo.error) throw stockBajo.error;

  const totalPeriodo = ventasPeriodo.reduce((sum, v) => sum + Number(v.total), 0);
  const totalPrev = ventasPrev.reduce((sum, v) => sum + Number(v.total), 0);
  const ventaPromedio = ventasPeriodo.length > 0 ? totalPeriodo / ventasPeriodo.length : 0;

  const pctDelta = (current, previous) => {
    if (!previous) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  return {
    ventas_periodo: {
      total: totalPeriodo,
      count: ventasPeriodo.length,
      delta_pct: pctDelta(totalPeriodo, totalPrev),
    },
    saldo_pendiente: {
      total: saldoActual,
      delta_pct: pctDelta(saldoActual, saldoHaceSemana),
    },
    productos_total: {
      count: productosTotal.count || 0,
    },
    stock_bajo: {
      count: stockBajo.count || 0,
      umbral: STOCK_BAJO_UMBRAL,
    },
    venta_promedio: {
      value: ventaPromedio,
      ventas_count: ventasPeriodo.length,
    },
  };
}

async function getSalesTimeSeries(days = 30) {
  const todayStart = startOfDayMx();
  const tomorrowStart = addDays(todayStart, 1);
  const fromStart = addDays(todayStart, -(days - 1));

  const ventas = await fetchVentasRange(
    fromStart.toISOString(),
    tomorrowStart.toISOString(),
    'fecha, total',
  );

  // Group by MX day
  const byDay = new Map();
  for (const venta of ventas) {
    const dateKey = toIsoDateMx(new Date(venta.fecha));
    const prev = byDay.get(dateKey) || { count: 0, total: 0 };
    byDay.set(dateKey, { count: prev.count + 1, total: prev.total + Number(venta.total) });
  }

  const series = [];
  for (let i = 0; i < days; i += 1) {
    const day = addDays(fromStart, i);
    const dateKey = toIsoDateMx(day);
    const entry = byDay.get(dateKey) || { count: 0, total: 0 };
    series.push({ date: dateKey, count: entry.count, total: entry.total });
  }
  return series;
}

async function getCategoryDistribution({ days = 30 } = {}) {
  const todayStart = startOfDayMx();
  const tomorrowStart = addDays(todayStart, 1);
  const periodStart = addDays(todayStart, -(days - 1));

  const ventas = await fetchVentasRange(
    periodStart.toISOString(),
    tomorrowStart.toISOString(),
    'id_venta',
  );
  if (ventas.length === 0) {
    return Object.entries(CATEGORY_LABELS).map(([tipo, label]) => ({
      tipo,
      label,
      units: 0,
      revenue: 0,
    }));
  }

  const ventaIds = ventas.map((v) => v.id_venta);
  const { data: items, error } = await supabaseAdmin
    .from('venta_producto')
    .select('cantidad, p_unitario_venta, producto:producto(tipo)')
    .in('id_venta', ventaIds);
  if (error) throw error;

  const byTipo = new Map();
  for (const key of Object.keys(CATEGORY_LABELS)) {
    byTipo.set(key, { units: 0, revenue: 0 });
  }
  for (const item of items || []) {
    const tipo = item.producto?.tipo;
    if (!tipo || !byTipo.has(tipo)) continue;
    const bucket = byTipo.get(tipo);
    bucket.units += Number(item.cantidad) || 0;
    bucket.revenue += (Number(item.cantidad) || 0) * (Number(item.p_unitario_venta) || 0);
  }

  return Array.from(byTipo.entries()).map(([tipo, stats]) => ({
    tipo,
    label: CATEGORY_LABELS[tipo],
    units: stats.units,
    revenue: stats.revenue,
  }));
}

async function getTopProducts({ limit = 10, days = 30 } = {}) {
  const todayStart = startOfDayMx();
  const tomorrowStart = addDays(todayStart, 1);
  const periodStart = addDays(todayStart, -(days - 1));

  const ventas = await fetchVentasRange(
    periodStart.toISOString(),
    tomorrowStart.toISOString(),
    'id_venta',
  );
  if (ventas.length === 0) return [];

  const ventaIds = ventas.map((v) => v.id_venta);
  const { data: items, error } = await supabaseAdmin
    .from('venta_producto')
    .select('id_producto, cantidad, p_unitario_venta, producto:producto(nombre_producto, tipo)')
    .in('id_venta', ventaIds);
  if (error) throw error;

  const byProducto = new Map();
  for (const item of items || []) {
    const id = item.id_producto;
    const prev = byProducto.get(id) || {
      id_producto: id,
      nombre_producto: item.producto?.nombre_producto || `#${id}`,
      tipo: item.producto?.tipo || null,
      units: 0,
      revenue: 0,
    };
    prev.units += Number(item.cantidad) || 0;
    prev.revenue += (Number(item.cantidad) || 0) * (Number(item.p_unitario_venta) || 0);
    byProducto.set(id, prev);
  }

  return Array.from(byProducto.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

async function getCriticalDebts({ limit = 5 } = {}) {
  const { data: ventas, error: ventasError } = await supabaseAdmin
    .from('venta')
    .select('id_venta, id_cliente, fecha, total')
    .eq('tipo_pago', 'A');
  if (ventasError) throw ventasError;
  if (!ventas || ventas.length === 0) return [];

  const ventaIds = ventas.map((v) => v.id_venta);
  const { data: abonos, error: abonosError } = await supabaseAdmin
    .from('abonos')
    .select('id_venta, monto_abonado')
    .in('id_venta', ventaIds);
  if (abonosError) throw abonosError;

  const abonadoPorVenta = new Map();
  for (const abono of abonos || []) {
    abonadoPorVenta.set(
      abono.id_venta,
      (abonadoPorVenta.get(abono.id_venta) || 0) + Number(abono.monto_abonado),
    );
  }

  const porCliente = new Map();
  for (const venta of ventas) {
    const abonado = abonadoPorVenta.get(venta.id_venta) || 0;
    const saldo = Number(venta.total) - abonado;
    if (saldo <= 0) continue;

    const prev = porCliente.get(venta.id_cliente) || {
      id_cliente: venta.id_cliente,
      saldo_total: 0,
      ventas_count: 0,
      oldest_fecha: venta.fecha,
    };
    prev.saldo_total += saldo;
    prev.ventas_count += 1;
    if (new Date(venta.fecha) < new Date(prev.oldest_fecha)) {
      prev.oldest_fecha = venta.fecha;
    }
    porCliente.set(venta.id_cliente, prev);
  }

  if (porCliente.size === 0) return [];

  const clienteIds = Array.from(porCliente.keys());
  const { data: clientes, error: clientesError } = await supabaseAdmin
    .from('cliente')
    .select('id_cliente, nombre, telefono')
    .in('id_cliente', clienteIds);
  if (clientesError) throw clientesError;

  const now = Date.now();
  return (clientes || [])
    .map((cliente) => {
      const entry = porCliente.get(cliente.id_cliente);
      const daysOverdue = Math.floor((now - new Date(entry.oldest_fecha).getTime()) / 86400000);
      return {
        id_cliente: cliente.id_cliente,
        nombre: cliente.nombre,
        telefono: cliente.telefono,
        saldo_total: entry.saldo_total,
        ventas_count: entry.ventas_count,
        days_overdue: daysOverdue,
      };
    })
    .sort((a, b) => b.saldo_total - a.saldo_total)
    .slice(0, limit);
}

module.exports = {
  getKpis,
  getSalesTimeSeries,
  getCategoryDistribution,
  getTopProducts,
  getCriticalDebts,
};
