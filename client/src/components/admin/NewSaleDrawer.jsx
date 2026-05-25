import { useState, useEffect, useRef } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { toast } from 'sonner';
import { Loader2, Search, Trash2, Upload, X } from 'lucide-react';
import { adminApi } from '../../lib/api';
import { ventaSchema } from '../../schemas/ventaSchema';
import { downloadRemisionPdf } from '../../lib/remisionPdf';
import ClientSearchCombobox from '../ClientSearchCombobox';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { cn } from '../../lib/cn';
import { CurrencyAmount } from '../../lib/currency';

const SHAKE_DURATION = 400;

// Cache module-level de listas de productos (solo para "lista vacía" sin query).
// Evita el refetch al abrir/cerrar el drawer varias veces en un minuto.
const productCache = new Map();

function NewSaleDrawer({ open, onOpenChange, onCreated, editVentaId = null, onUpdated }) {
  const isEditMode = Boolean(editVentaId);
  const [selectedClient, setSelectedClient] = useState(null);
  const [productos, setProductos] = useState([]);
  const [tipoPago, setTipoPago] = useState('C');
  const [montoAbono, setMontoAbono] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [prefilling, setPrefilling] = useState(false);
  const [importing, setImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const pdfInputRef = useRef(null);

  const [productQuery, setProductQuery] = useState('');
  const [productResults, setProductResults] = useState([]);
  const [productSearching, setProductSearching] = useState(false);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const [shakeIndex, setShakeIndex] = useState(null);
  const shakeTimerRef = useRef(null);
  const productContainerRef = useRef(null);

  useEffect(
    () => () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    },
    [],
  );

  const triggerShake = (index) => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    setShakeIndex(null);
    requestAnimationFrame(() => {
      setShakeIndex(index);
      shakeTimerRef.current = setTimeout(() => setShakeIndex(null), SHAKE_DURATION);
    });
  };

  // Reset state when drawer closes
  useEffect(() => {
    if (!open) {
      setSelectedClient(null);
      setProductos([]);
      setTipoPago('C');
      setMontoAbono('');
      setErrors({});
      setProductQuery('');
      setProductResults([]);
      setProductDropdownOpen(false);
      setImporting(false);
      setIsDragging(false);
    }
  }, [open]);

  // Prefill state when opening in edit mode
  useEffect(() => {
    if (!open || !editVentaId) return;

    let cancelled = false;

    async function prefill() {
      setPrefilling(true);
      try {
        const res = await adminApi.get(`/ventas/${editVentaId}`);
        if (cancelled) return;
        const venta = res.data;

        if (venta.cliente) {
          setSelectedClient({
            id_cliente: venta.id_cliente,
            nombre: venta.cliente.nombre,
            telefono: venta.cliente.telefono,
            email: venta.cliente.email,
          });
        }

        setTipoPago(venta.tipo_pago);

        // Map venta_producto rows back to the form's product shape
        const prefillProducts = (venta.productos || []).map((item) => ({
          id_producto: item.id_producto,
          nombre_producto: item.producto?.nombre_producto || `Producto ${item.id_producto}`,
          precio: Number(item.p_unitario_venta),
          // Stock here is "available + what this venta is holding" so editing keeps the same stock pool
          stock: Number(item.producto?.stock ?? 0) + Number(item.cantidad),
          cantidad: Number(item.cantidad),
          imagen_url: item.producto?.imagen_url ?? null,
        }));
        setProductos(prefillProducts);

        // For credito, pre-fill the first abono as the initial one
        if (venta.tipo_pago === 'A' && venta.abonos?.length > 0) {
          setMontoAbono(String(venta.abonos[0].monto_abonado));
        }
      } catch {
        toast.error('No se pudo cargar la venta para edicion');
      } finally {
        if (!cancelled) setPrefilling(false);
      }
    }

    prefill();
    return () => {
      cancelled = true;
    };
  }, [open, editVentaId]);

  const importFromPdf = async (file) => {
    setImporting(true);
    try {
      const { parseSalePdf } = await import('../../lib/pdfImport');
      const parsed = await parseSalePdf(file);

      // Buscar cliente por nombre
      let foundClient = null;
      if (parsed.clienteNombre) {
        const clientRes = await adminApi.get(
          `/clientes?q=${encodeURIComponent(parsed.clienteNombre)}`,
        );
        foundClient = clientRes.data?.[0] ?? null;
      }

      // Buscar todos los productos en paralelo por nombre
      const searchResults = await Promise.allSettled(
        parsed.productos.map((p) =>
          adminApi.get(`/productos?search=${encodeURIComponent(p.nombre_producto)}`),
        ),
      );

      const productosImportados = [];
      parsed.productos.forEach((p, i) => {
        const result = searchResults[i];
        if (result.status === 'fulfilled') {
          const match = result.value.data?.[0];
          if (match) {
            productosImportados.push({
              id_producto: match.id_producto,
              nombre_producto: match.nombre_producto,
              precio: Number(match.precio),
              stock: Number(match.stock),
              cantidad: p.cantidad,
              imagen_url: match.imagen_url ?? null,
            });
          }
        }
      });

      if (foundClient) setSelectedClient(foundClient);
      if (parsed.tipoPago) setTipoPago(parsed.tipoPago);
      if (productosImportados.length > 0) setProductos(productosImportados);

      const parts = [];
      if (foundClient) parts.push(foundClient.nombre);
      else if (parsed.clienteNombre) parts.push(`"${parsed.clienteNombre}" no encontrado`);
      if (productosImportados.length > 0) {
        parts.push(`${productosImportados.length} de ${parsed.productos.length} producto(s)`);
      }
      toast.success(`Ticket importado — ${parts.join(', ')}`);
    } catch {
      toast.error('No se pudo leer el PDF');
    } finally {
      setImporting(false);
    }
  };

  const fetchProducts = async (searchQuery) => {
    setProductSearching(true);
    try {
      const trimmed = searchQuery.trim();
      const params = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
      // Cache TTL de 30s para la lista vacía (caso del focus sin búsqueda), que
      // es la que se dispara al abrir el drawer. Búsquedas con query siempre
      // van al servidor porque los resultados dependen del texto.
      const cacheKey = `products:${params}`;
      const now = Date.now();
      if (!trimmed) {
        const cached = productCache.get(cacheKey);
        if (cached && now - cached.at < 30_000) {
          const addedIds = new Set(productos.map((p) => p.id_producto));
          setProductResults(cached.items.filter((item) => !addedIds.has(item.id_producto)));
          setProductDropdownOpen(true);
          setProductSearching(false);
          return;
        }
      }
      const res = await adminApi.get(`/productos${params}`);
      const items = res.data ?? [];
      if (!trimmed) productCache.set(cacheKey, { items, at: now });
      const addedIds = new Set(productos.map((p) => p.id_producto));
      setProductResults(items.filter((item) => !addedIds.has(item.id_producto)));
      setProductDropdownOpen(true);
    } catch {
      setProductResults([]);
    } finally {
      setProductSearching(false);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    if (!productQuery.trim()) {
      setProductResults([]);
      return undefined;
    }

    const timer = setTimeout(() => fetchProducts(productQuery), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productQuery, productos, open]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (productContainerRef.current && !productContainerRef.current.contains(e.target)) {
        setProductDropdownOpen(false);
      }
    }

    function handleEscape(e) {
      if (e.key === 'Escape') setProductDropdownOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const addProduct = (product) => {
    setProductos((prev) => [
      ...prev,
      {
        id_producto: product.id_producto,
        nombre_producto: product.nombre_producto,
        precio: Number(product.precio),
        stock: Number(product.stock),
        cantidad: 1,
        imagen_url: product.imagen_url ?? null,
      },
    ]);
    setProductQuery('');
    setProductResults([]);
    setProductDropdownOpen(false);
    setErrors((prev) => {
      if (!prev.productos) return prev;
      const next = { ...prev };
      delete next.productos;
      return next;
    });
  };

  const updateCantidad = (index, rawValue, maxStock) => {
    const digits = rawValue.replace(/\D/g, '').slice(0, 6);

    // Allow empty while typing — we'll clamp on blur.
    if (!digits) {
      setProductos((prev) => prev.map((p, i) => (i === index ? { ...p, cantidad: '' } : p)));
      return;
    }

    const parsed = parseInt(digits, 10);

    // Reject values over stock: bounce back (no state update) + shake feedback.
    if (parsed > maxStock) {
      triggerShake(index);
      return;
    }

    setProductos((prev) => prev.map((p, i) => (i === index ? { ...p, cantidad: parsed } : p)));
    setErrors((prev) => {
      const key = `productos.${index}.cantidad`;
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const commitCantidadOnBlur = (index) => {
    setProductos((prev) =>
      prev.map((p, i) => {
        if (i !== index) return p;
        const current = typeof p.cantidad === 'number' ? p.cantidad : parseInt(p.cantidad, 10);
        if (!Number.isFinite(current) || current < 1) return { ...p, cantidad: 1 };
        return p;
      }),
    );
  };

  const removeProduct = (index) => {
    setProductos((prev) => prev.filter((_, i) => i !== index));
  };

  const total = productos.reduce((sum, p) => sum + p.precio * p.cantidad, 0);
  const minAbono = Math.ceil(total * 0.5 * 100) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = {
      id_cliente: selectedClient?.id_cliente ?? 0,
      tipo_pago: tipoPago,
      productos,
      monto_abono_inicial: tipoPago === 'A' && montoAbono ? Number(montoAbono) : null,
    };

    const result = ventaSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path.join('.');
        if (!fieldErrors[path]) fieldErrors[path] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        id_cliente: result.data.id_cliente,
        tipo_pago: result.data.tipo_pago,
        productos: result.data.productos.map((p) => ({
          id_producto: p.id_producto,
          cantidad: p.cantidad,
        })),
        monto_abono_inicial: result.data.monto_abono_inicial ?? null,
      };

      const res = isEditMode
        ? await adminApi.put(`/ventas/${editVentaId}`, payload)
        : await adminApi.post('/ventas', payload);

      const ventaId = res.data?.id_venta;
      if (isEditMode) {
        toast.success('Venta actualizada');
        onUpdated?.(res.data);
      } else if (ventaId) {
        toast.success('Venta registrada', {
          action: {
            label: 'Generar PDF',
            onClick: async () => {
              try {
                const detailRes = await adminApi.get(`/ventas/${ventaId}`);
                await downloadRemisionPdf(detailRes.data);
              } catch {
                toast.error('Error al generar el PDF');
              }
            },
          },
        });
        onCreated?.();
      } else {
        toast.success('Venta registrada');
        onCreated?.();
      }

      onOpenChange(false);
    } catch (err) {
      toast.error(err.message || 'Error al registrar la venta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-40 bg-slate-950/40',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            // Mobile: bottom sheet
            'fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col rounded-t-3xl bg-white shadow-2xl',
            // Desktop: right drawer
            'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-2xl lg:rounded-none lg:rounded-l-3xl',
            // Animation
            'transition-transform duration-300 ease-drawer',
            'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
            'lg:data-[starting-style]:translate-y-0 lg:data-[ending-style]:translate-y-0',
            'lg:data-[starting-style]:translate-x-full lg:data-[ending-style]:translate-x-full',
          )}
        >
          {/* Drag handle (mobile) */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 lg:hidden"
          />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <Dialog.Title className="text-base font-bold text-slate-900">
                {isEditMode ? 'Editar venta' : 'Nueva venta'}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500">
                {isEditMode
                  ? 'Modifica cliente, productos o la forma de pago'
                  : 'Selecciona cliente, productos y la forma de pago'}
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>

          {/* Form body */}
          <form
            id="new-sale-drawer-form"
            onSubmit={handleSubmit}
            className="no-scrollbar flex-1 overflow-y-auto px-6 py-5"
          >
            <div className="flex flex-col gap-6">
              {/* PDF Import — solo en nueva venta */}
              {!isEditMode && (
                <div
                  role="button"
                  tabIndex={importing ? -1 : 0}
                  aria-label="Importar ticket PDF"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') pdfInputRef.current?.click();
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file?.type === 'application/pdf') {
                      importFromPdf(file);
                    } else {
                      toast.error('Solo se aceptan archivos PDF');
                    }
                  }}
                  onClick={() => !importing && pdfInputRef.current?.click()}
                  className={cn(
                    'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-5 transition-colors duration-150 ease-out',
                    isDragging
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/50',
                    importing && 'cursor-default opacity-70',
                  )}
                >
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) importFromPdf(file);
                      // eslint-disable-next-line no-param-reassign
                      e.target.value = '';
                    }}
                  />
                  {importing ? (
                    <Loader2 className="size-5 animate-spin text-primary" />
                  ) : (
                    <Upload className="size-5 text-slate-400" />
                  )}
                  <p className="text-sm text-slate-500">
                    {importing
                      ? 'Leyendo ticket...'
                      : 'Arrastra un ticket PDF o haz clic para importar'}
                  </p>
                </div>
              )}

              {/* Cliente */}
              <fieldset className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4">
                <legend className="px-2 text-sm font-medium text-slate-700">Cliente</legend>
                <ClientSearchCombobox
                  value={selectedClient}
                  onSelect={(cliente) => {
                    setSelectedClient(cliente);
                    setErrors((prev) => {
                      if (!prev.id_cliente) return prev;
                      const next = { ...prev };
                      delete next.id_cliente;
                      return next;
                    });
                  }}
                  error={errors.id_cliente}
                />
              </fieldset>

              {/* Productos */}
              <fieldset className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4">
                <legend className="px-2 text-sm font-medium text-slate-700">Productos</legend>

                <div ref={productContainerRef} className="relative">
                  <div className="relative">
                    <input
                      type="text"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      onFocus={() => {
                        if (!productQuery.trim() && productResults.length === 0) fetchProducts('');
                        else if (productResults.length > 0) setProductDropdownOpen(true);
                      }}
                      placeholder="Buscar producto por nombre"
                      className="h-11 w-full cursor-text rounded-lg border border-slate-300 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3">
                      {productSearching ? (
                        <Loader2 className="size-4 animate-spin text-slate-400" />
                      ) : (
                        <Search className="size-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {productDropdownOpen && (
                    <div className="no-scrollbar absolute top-full z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                      {productResults.length === 0 && !productSearching && (
                        <p className="px-3 py-2 text-sm text-slate-500">
                          No se encontraron productos
                        </p>
                      )}
                      {productResults.map((product) => (
                        <button
                          key={product.id_producto}
                          type="button"
                          onClick={() => addProduct(product)}
                          className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors duration-150 ease-out hover:bg-slate-50"
                        >
                          {product.imagen_url ? (
                            <img
                              src={product.imagen_url}
                              alt=""
                              className="size-9 shrink-0 rounded-md object-cover"
                            />
                          ) : (
                            <div className="size-9 shrink-0 rounded-md bg-slate-100" />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-slate-900">
                              {product.nombre_producto}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs tabular-nums text-slate-500">
                              Stock: {product.stock} ·
                              <CurrencyAmount value={product.precio} />
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {errors.productos && <p className="text-sm text-red-600">{errors.productos}</p>}

                {productos.length > 0 && (
                  <div className="no-scrollbar overflow-x-auto rounded-lg border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">
                            Producto
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">
                            P. unit.
                          </th>
                          <th className="w-24 px-3 py-2 text-center text-xs font-medium text-slate-500">
                            Cantidad
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">
                            Subtotal
                          </th>
                          <th className="w-10 px-3 py-2">
                            <span className="sr-only">Acciones</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {productos.map((p, i) => {
                          const cantidadError = errors[`productos.${i}.cantidad`];
                          return (
                            <tr key={p.id_producto}>
                              <td className="px-3 py-2">
                                <div className="flex items-center gap-2">
                                  {p.imagen_url ? (
                                    <img
                                      src={p.imagen_url}
                                      alt=""
                                      className="size-8 shrink-0 rounded object-cover"
                                    />
                                  ) : (
                                    <div className="size-8 shrink-0 rounded bg-slate-100" />
                                  )}
                                  <div className="min-w-0">
                                    <span className="block truncate text-sm text-slate-900">
                                      {p.nombre_producto}
                                    </span>
                                    <span className="text-xs tabular-nums text-slate-400">
                                      stock: {p.stock}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-sm tabular-nums text-slate-700">
                                <CurrencyAmount value={p.precio} />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  autoComplete="off"
                                  value={p.cantidad}
                                  onChange={(e) => updateCantidad(i, e.target.value, p.stock)}
                                  onBlur={() => commitCantidadOnBlur(i)}
                                  aria-invalid={shakeIndex === i || Boolean(cantidadError)}
                                  className={cn(
                                    'w-full cursor-text rounded border px-2 py-1 text-center text-sm tabular-nums outline-none',
                                    'transition-[border-color,background-color,color] duration-150 ease-out',
                                    'focus:ring-1',
                                    shakeIndex === i
                                      ? 'animate-shake-x border-red-500 bg-red-50 text-red-600'
                                      : cantidadError
                                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                        : 'border-slate-300 focus:border-slate-500 focus:ring-slate-500',
                                  )}
                                />
                                {cantidadError && (
                                  <p className="mt-0.5 text-xs text-red-600">{cantidadError}</p>
                                )}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium tabular-nums text-slate-900">
                                <CurrencyAmount
                                  value={Number(p.precio) * Number(p.cantidad || 0)}
                                />
                              </td>
                              <td className="px-3 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeProduct(i)}
                                  className="cursor-pointer rounded p-1 text-slate-400 transition-colors duration-150 ease-out hover:bg-red-50 hover:text-red-600"
                                  aria-label={`Quitar ${p.nombre_producto}`}
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </fieldset>

              {/* Pago */}
              <fieldset className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4">
                <legend className="px-2 text-sm font-medium text-slate-700">Pago</legend>

                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                  <span className="text-sm font-medium text-slate-700">Total</span>
                  <CurrencyAmount
                    value={total}
                    className="text-xl font-bold tabular-nums text-slate-900"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-slate-700">Tipo de pago</span>
                  <div className="flex gap-4">
                    {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name="tipo_pago"
                        value="C"
                        checked={tipoPago === 'C'}
                        onChange={() => {
                          setTipoPago('C');
                          setMontoAbono('');
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.tipo_pago;
                            delete next.monto_abono_inicial;
                            return next;
                          });
                        }}
                        className="cursor-pointer"
                      />
                      Contado
                    </label>
                    {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name="tipo_pago"
                        value="A"
                        checked={tipoPago === 'A'}
                        onChange={() => {
                          setTipoPago('A');
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.tipo_pago;
                            return next;
                          });
                        }}
                        className="cursor-pointer"
                      />
                      Crédito (Adeudo)
                    </label>
                  </div>
                  {errors.tipo_pago && <p className="text-sm text-red-600">{errors.tipo_pago}</p>}
                </div>

                {tipoPago === 'A' && !isEditMode && (
                  <Input
                    label="Abono inicial"
                    id="monto_abono"
                    name="monto_abono"
                    type="number"
                    step="0.01"
                    value={montoAbono}
                    onChange={(e) => {
                      setMontoAbono(e.target.value);
                      setErrors((prev) => {
                        if (!prev.monto_abono_inicial) return prev;
                        const next = { ...prev };
                        delete next.monto_abono_inicial;
                        return next;
                      });
                    }}
                    error={errors.monto_abono_inicial}
                    placeholder="0.00"
                    startAdornment="$"
                    endAdornment="MXN"
                    className="tabular-nums"
                  />
                )}
                {tipoPago === 'A' && !isEditMode && total > 0 && (
                  <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                    Mínimo 50% del total:
                    <CurrencyAmount
                      value={minAbono}
                      className="font-medium tabular-nums text-slate-700"
                    />
                  </p>
                )}
              </fieldset>
            </div>
          </form>

          {/* Footer actions */}
          <div
            className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
            >
              Cancelar
            </button>
            <Button
              type="submit"
              form="new-sale-drawer-form"
              loading={loading || prefilling}
              className="rounded-xl"
            >
              {isEditMode ? 'Guardar cambios' : 'Registrar venta'}
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default NewSaleDrawer;
