const { supabaseAdmin } = require('../config/supabase');

/**
 * Devuelve la lista de clientes con saldo pendiente > 0, junto con sus
 * ventas a credito y el desglose (total, abonado, saldo) por venta.
 * Ordena por saldo total descendente.
 *
 * Estructura:
 * [
 *   {
 *     id_cliente, nombre, telefono, email, escuela,
 *     saldo_total, ventas_pendientes,
 *     ventas: [{ id_venta, fecha, total, abonado, saldo }]
 *   }
 * ]
 */
async function getAdeudos({ q } = {}) {
  // 1. Pull all credit sales
  const { data: ventas, error: ventasError } = await supabaseAdmin
    .from('venta')
    .select('id_venta, id_cliente, fecha, total')
    .eq('tipo_pago', 'A')
    .order('fecha', { ascending: false });

  if (ventasError) throw ventasError;
  if (!ventas || ventas.length === 0) return [];

  const ventaIds = ventas.map((v) => v.id_venta);

  // 2. Pull all abonos for those sales
  const { data: abonos, error: abonosError } = await supabaseAdmin
    .from('abonos')
    .select('id_venta, monto_abonado')
    .in('id_venta', ventaIds);

  if (abonosError) throw abonosError;

  // 3. Compute abonado per venta
  const abonadoPorVenta = new Map();
  for (const abono of abonos || []) {
    abonadoPorVenta.set(
      abono.id_venta,
      (abonadoPorVenta.get(abono.id_venta) || 0) + Number(abono.monto_abonado),
    );
  }

  // 4. Group pending ventas per cliente
  const ventasPorCliente = new Map();
  for (const venta of ventas) {
    const abonado = abonadoPorVenta.get(venta.id_venta) || 0;
    const saldo = Number(venta.total) - abonado;
    if (saldo <= 0) continue;

    const lista = ventasPorCliente.get(venta.id_cliente) || [];
    lista.push({
      id_venta: venta.id_venta,
      fecha: venta.fecha,
      total: Number(venta.total),
      abonado,
      saldo,
    });
    ventasPorCliente.set(venta.id_cliente, lista);
  }

  if (ventasPorCliente.size === 0) return [];

  // 5. Fetch cliente details
  const clienteIds = Array.from(ventasPorCliente.keys());
  let clienteQuery = supabaseAdmin
    .from('cliente')
    .select('id_cliente, nombre, telefono, email, escuela')
    .in('id_cliente', clienteIds);

  if (q) {
    clienteQuery = clienteQuery.or(`nombre.ilike.%${q}%,telefono.ilike.%${q}%,email.ilike.%${q}%`);
  }

  const { data: clientes, error: clientesError } = await clienteQuery;
  if (clientesError) throw clientesError;

  // 6. Join + aggregate
  const adeudos = (clientes || []).map((cliente) => {
    const ventasPendientes = ventasPorCliente.get(cliente.id_cliente) || [];
    const saldoTotal = ventasPendientes.reduce((sum, v) => sum + v.saldo, 0);
    return {
      ...cliente,
      saldo_total: saldoTotal,
      ventas_pendientes: ventasPendientes.length,
      ventas: ventasPendientes,
    };
  });

  // 7. Sort by saldo desc
  adeudos.sort((a, b) => b.saldo_total - a.saldo_total);

  return adeudos;
}

module.exports = { getAdeudos };
