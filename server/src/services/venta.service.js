const { supabaseAdmin } = require('../config/supabase');

const STORAGE_BUCKET = 'productos';

function getProductImageUrl(imagePath) {
  if (!imagePath) return null;
  const { data } = supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(imagePath);
  return data.publicUrl;
}

async function getVentaById(id) {
  const { data: venta, error: ventaError } = await supabaseAdmin
    .from('venta')
    .select('*, cliente(*)')
    .eq('id_venta', id)
    .single();

  if (ventaError || !venta) {
    const err = new Error('Venta no encontrada');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const { data: productos, error: prodError } = await supabaseAdmin
    .from('venta_producto')
    .select('*, producto(nombre_producto, tipo, imagen, stock)')
    .eq('id_venta', id);

  if (prodError) throw prodError;

  let abonos = [];
  let saldoPendiente = 0;

  if (venta.tipo_pago === 'A') {
    const { data: abonosData, error: abonosError } = await supabaseAdmin
      .from('abonos')
      .select('*')
      .eq('id_venta', id)
      .order('fecha', { ascending: true });

    if (abonosError) throw abonosError;

    abonos = abonosData;
    const totalAbonado = abonos.reduce((sum, a) => sum + Number(a.monto_abonado), 0);
    saldoPendiente = Number(venta.total) - totalAbonado;
  }

  const productosWithImageUrl = (productos || []).map((item) => ({
    ...item,
    producto: item.producto
      ? { ...item.producto, imagen_url: getProductImageUrl(item.producto.imagen) }
      : item.producto,
  }));

  return {
    ...venta,
    productos: productosWithImageUrl,
    abonos,
    saldo_pendiente: saldoPendiente,
  };
}

async function verifyProducts(productos) {
  const results = await Promise.all(
    productos.map(async (item) => {
      const { data: producto, error: prodError } = await supabaseAdmin
        .from('producto')
        .select('id_producto, precio, stock, nombre_producto')
        .eq('id_producto', item.id_producto)
        .maybeSingle();

      if (prodError) throw prodError;

      if (!producto) {
        const err = new Error(`Producto ${item.id_producto} no encontrado`);
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }

      if (producto.stock < item.cantidad) {
        const err = new Error(
          `Stock insuficiente para "${producto.nombre_producto}". Disponible: ${producto.stock}, solicitado: ${item.cantidad}`,
        );
        err.status = 400;
        err.code = 'VALIDATION_ERROR';
        throw err;
      }

      return { ...producto, cantidad: item.cantidad };
    }),
  );

  return results;
}

async function updateStock(productRows) {
  await Promise.all(
    productRows.map(async (p) => {
      const newStock = p.stock - p.cantidad;
      const { error: stockError } = await supabaseAdmin
        .from('producto')
        .update({ stock: newStock })
        .eq('id_producto', p.id_producto);

      if (stockError) throw stockError;
    }),
  );
}

async function createVenta(input) {
  const {
    id_cliente: idCliente,
    tipo_pago: tipoPago,
    productos,
    monto_abono_inicial: montoAbono,
  } = input;

  const { data: cliente, error: clienteError } = await supabaseAdmin
    .from('cliente')
    .select('id_cliente')
    .eq('id_cliente', idCliente)
    .maybeSingle();

  if (clienteError) throw clienteError;

  if (!cliente) {
    const err = new Error('Cliente no encontrado');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const productRows = await verifyProducts(productos);

  const total = productRows.reduce((sum, p) => sum + p.cantidad * Number(p.precio), 0);

  if (tipoPago === 'A') {
    const minAbono = total * 0.5;
    if (!montoAbono || montoAbono < minAbono) {
      const err = new Error(
        `El abono inicial debe ser al menos 50% del total ($${minAbono.toFixed(2)})`,
      );
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
  }

  const { data: venta, error: ventaError } = await supabaseAdmin
    .from('venta')
    .insert({
      id_cliente: idCliente,
      fecha: new Date().toISOString(),
      tipo_pago: tipoPago,
      total,
    })
    .select('id_venta')
    .single();

  if (ventaError) throw ventaError;

  const ventaId = venta.id_venta;

  try {
    const ventaProductos = productRows.map((p) => ({
      id_venta: ventaId,
      id_producto: p.id_producto,
      cantidad: p.cantidad,
      p_unitario_venta: p.precio,
    }));

    const { error: vpError } = await supabaseAdmin.from('venta_producto').insert(ventaProductos);

    if (vpError) throw vpError;

    if (tipoPago === 'A') {
      const { error: abonoError } = await supabaseAdmin.from('abonos').insert({
        id_venta: ventaId,
        monto_abonado: montoAbono,
        fecha: new Date().toISOString(),
      });

      if (abonoError) throw abonoError;
    }

    await updateStock(productRows);
  } catch (err) {
    await supabaseAdmin.from('venta').delete().eq('id_venta', ventaId);
    throw err;
  }

  return getVentaById(ventaId);
}

async function getVentas({ limit = 20, offset = 0, search, tipoPago, idCliente } = {}) {
  let query = supabaseAdmin
    .from('venta')
    .select('*, cliente(nombre, telefono, email), abonos(monto_abonado)', { count: 'exact' });

  if (tipoPago) {
    query = query.eq('tipo_pago', tipoPago);
  }

  if (idCliente) {
    query = query.eq('id_cliente', idCliente);
  }

  if (search) {
    const { data: clientes, error: searchError } = await supabaseAdmin
      .from('cliente')
      .select('id_cliente')
      .ilike('nombre', `%${search}%`);

    if (searchError) throw searchError;

    const ids = clientes.map((c) => c.id_cliente);

    if (ids.length === 0) {
      return { ventas: [], total: 0 };
    }

    query = query.in('id_cliente', ids);
  }

  query = query.order('fecha', { ascending: false }).range(offset, offset + limit - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  const ventas = (data || []).map((v) => {
    const totalAbonado = (v.abonos || []).reduce((sum, a) => sum + Number(a.monto_abonado), 0);
    const saldoPendiente = v.tipo_pago === 'A' ? Number(v.total) - totalAbonado : 0;
    const { abonos: _abonos, ...rest } = v;
    return { ...rest, saldo_pendiente: saldoPendiente };
  });

  return { ventas, total: count };
}

async function createAbono(ventaId, payload) {
  const venta = await getVentaById(ventaId);

  if (venta.tipo_pago !== 'A') {
    const err = new Error('Solo se pueden registrar abonos en ventas a credito');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  if (venta.saldo_pendiente <= 0) {
    const err = new Error('La venta ya esta liquidada');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  if (payload.monto_abonado > venta.saldo_pendiente) {
    const err = new Error(`El abono excede el saldo pendiente (${venta.saldo_pendiente})`);
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const { error: insertError } = await supabaseAdmin.from('abonos').insert({
    id_venta: ventaId,
    monto_abonado: payload.monto_abonado,
  });

  if (insertError) throw insertError;

  return getVentaById(ventaId);
}

async function updateVenta(ventaId, input) {
  const {
    id_cliente: idCliente,
    tipo_pago: tipoPago,
    productos,
    monto_abono_inicial: montoAbono,
  } = input;

  // 1. Verify venta exists
  const { data: existingVenta, error: checkError } = await supabaseAdmin
    .from('venta')
    .select('id_venta, tipo_pago, id_cliente')
    .eq('id_venta', ventaId)
    .single();

  if (checkError || !existingVenta) {
    const err = new Error('Venta no encontrada');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  // 1b. Verify new client exists (when changing client)
  if (idCliente !== existingVenta.id_cliente) {
    const { data: clienteCheck, error: clienteCheckError } = await supabaseAdmin
      .from('cliente')
      .select('id_cliente')
      .eq('id_cliente', idCliente)
      .maybeSingle();

    if (clienteCheckError) throw clienteCheckError;

    if (!clienteCheck) {
      const err = new Error('Cliente no encontrado');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }
  }

  // 1c. Fetch existing abonos (needed to decide whether to preserve or replace)
  const { data: existingAbonos, error: abonosCheckError } = await supabaseAdmin
    .from('abonos')
    .select('id_abono, monto_abonado')
    .eq('id_venta', ventaId);

  if (abonosCheckError) throw abonosCheckError;

  const hasExistingAbonos = existingAbonos && existingAbonos.length > 0;
  const isChangingToContado = existingVenta.tipo_pago === 'A' && tipoPago === 'C';

  // 2. Get old venta_producto to compute stock restoration
  const { data: oldItems, error: oldItemsError } = await supabaseAdmin
    .from('venta_producto')
    .select('id_producto, cantidad')
    .eq('id_venta', ventaId);

  if (oldItemsError) throw oldItemsError;

  const restoreMap = new Map();
  for (const item of oldItems || []) {
    restoreMap.set(item.id_producto, Number(item.cantidad));
  }

  // 3. Fetch all relevant productos (old + new) with their current stock
  const productoIds = new Set([
    ...(oldItems || []).map((i) => i.id_producto),
    ...productos.map((p) => p.id_producto),
  ]);

  const { data: productoRows, error: productosError } = await supabaseAdmin
    .from('producto')
    .select('id_producto, precio, stock, nombre_producto')
    .in('id_producto', Array.from(productoIds));

  if (productosError) throw productosError;

  const productoMap = new Map(productoRows.map((p) => [p.id_producto, p]));

  // 4. Validate new items against (current_stock + restored_quantity)
  for (const item of productos) {
    const producto = productoMap.get(item.id_producto);
    if (!producto) {
      const err = new Error(`Producto ${item.id_producto} no encontrado`);
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }
    const restored = restoreMap.get(item.id_producto) || 0;
    const available = Number(producto.stock) + restored;
    if (available < item.cantidad) {
      const err = new Error(
        `Stock insuficiente para "${producto.nombre_producto}". Disponible: ${available}, solicitado: ${item.cantidad}`,
      );
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
  }

  // 5. Compute new total
  const newTotal = productos.reduce((sum, item) => {
    const producto = productoMap.get(item.id_producto);
    return sum + item.cantidad * Number(producto.precio);
  }, 0);

  // 6. Validate credito min abono (solo si no hay abonos previos que conservar)
  if (tipoPago === 'A' && !hasExistingAbonos) {
    const minAbono = newTotal * 0.5;
    if (!montoAbono || montoAbono < minAbono) {
      const err = new Error(
        `El abono inicial debe ser al menos 50% del total ($${minAbono.toFixed(2)})`,
      );
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
  }

  // 7. Delete old venta_producto; preservar abonos a menos que se cambie a contado
  await supabaseAdmin.from('venta_producto').delete().eq('id_venta', ventaId);
  if (isChangingToContado) {
    await supabaseAdmin.from('abonos').delete().eq('id_venta', ventaId);
  }

  // 8. Restore old stock
  await Promise.all(
    (oldItems || []).map(async (item) => {
      const producto = productoMap.get(item.id_producto);
      if (!producto) return;
      await supabaseAdmin
        .from('producto')
        .update({ stock: Number(producto.stock) + Number(item.cantidad) })
        .eq('id_producto', item.id_producto);
      // Update local map so subsequent decrement uses restored value
      productoMap.set(item.id_producto, {
        ...producto,
        stock: Number(producto.stock) + Number(item.cantidad),
      });
    }),
  );

  // 9. Insert new venta_producto
  const newVentaProductos = productos.map((item) => {
    const producto = productoMap.get(item.id_producto);
    return {
      id_venta: ventaId,
      id_producto: item.id_producto,
      cantidad: item.cantidad,
      p_unitario_venta: producto.precio,
    };
  });

  const { error: insertError } = await supabaseAdmin
    .from('venta_producto')
    .insert(newVentaProductos);

  if (insertError) throw insertError;

  // 10. Decrement stock for new items (aggregate duplicates to avoid race conditions)
  const stockDecrements = new Map();
  for (const item of productos) {
    stockDecrements.set(
      item.id_producto,
      (stockDecrements.get(item.id_producto) ?? 0) + Number(item.cantidad),
    );
  }
  await Promise.all(
    Array.from(stockDecrements.entries()).map(async ([idProducto, totalCantidad]) => {
      const producto = productoMap.get(idProducto);
      await supabaseAdmin
        .from('producto')
        .update({ stock: Number(producto.stock) - totalCantidad })
        .eq('id_producto', idProducto);
    }),
  );

  // 11. Update venta row
  const { error: updateError } = await supabaseAdmin
    .from('venta')
    .update({
      id_cliente: idCliente,
      tipo_pago: tipoPago,
      total: newTotal,
    })
    .eq('id_venta', ventaId);

  if (updateError) throw updateError;

  // 12. Si crédito sin abonos previos, insertar abono inicial
  if (tipoPago === 'A' && !hasExistingAbonos && montoAbono) {
    const { error: abonoError } = await supabaseAdmin.from('abonos').insert({
      id_venta: ventaId,
      monto_abonado: montoAbono,
      fecha: new Date().toISOString(),
    });
    if (abonoError) throw abonoError;
  }

  return getVentaById(ventaId);
}

async function deleteVenta(ventaId) {
  // 1. Verificar que exista y obtener productos para restaurar stock
  const { data: venta, error: ventaError } = await supabaseAdmin
    .from('venta')
    .select('id_venta')
    .eq('id_venta', ventaId)
    .single();

  if (ventaError || !venta) {
    const err = new Error('Venta no encontrada');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const { data: ventaProductos, error: vpError } = await supabaseAdmin
    .from('venta_producto')
    .select('id_producto, cantidad')
    .eq('id_venta', ventaId);

  if (vpError) throw vpError;

  // 2. Restaurar stock: sumar de vuelta lo que se habia descontado
  if (ventaProductos && ventaProductos.length > 0) {
    await Promise.all(
      ventaProductos.map(async (item) => {
        const { data: producto, error: prodError } = await supabaseAdmin
          .from('producto')
          .select('stock')
          .eq('id_producto', item.id_producto)
          .single();

        if (prodError || !producto) return;

        await supabaseAdmin
          .from('producto')
          .update({ stock: Number(producto.stock) + Number(item.cantidad) })
          .eq('id_producto', item.id_producto);
      }),
    );
  }

  // 3. Borrar dependencias (venta_producto y abonos) antes de la venta
  await supabaseAdmin.from('venta_producto').delete().eq('id_venta', ventaId);
  await supabaseAdmin.from('abonos').delete().eq('id_venta', ventaId);

  // 4. Borrar la venta
  const { error: deleteError } = await supabaseAdmin.from('venta').delete().eq('id_venta', ventaId);

  if (deleteError) throw deleteError;

  return { id_venta: ventaId };
}

module.exports = {
  createVenta,
  getVentas,
  getVentaById,
  createAbono,
  deleteVenta,
  updateVenta,
};
