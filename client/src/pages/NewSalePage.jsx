import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, FileText, Loader2, Search, Trash2 } from 'lucide-react';
import { adminApi } from '../lib/api';
import { ventaSchema } from '../schemas/ventaSchema';
import { downloadSalePdf, downloadCotizacionPdf } from '../lib/salePdf';
import ClientSearchCombobox from '../components/ClientSearchCombobox';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { CurrencyAmount, formatCurrency } from '../lib/currency';

function NewSalePage() {
  const navigate = useNavigate();

  const [selectedClient, setSelectedClient] = useState(null);
  const [productos, setProductos] = useState([]);
  const [tipoPago, setTipoPago] = useState('C');
  const [montoAbono, setMontoAbono] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const [productQuery, setProductQuery] = useState('');
  const [productResults, setProductResults] = useState([]);
  const [productSearching, setProductSearching] = useState(false);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const productContainerRef = useRef(null);

  const fetchProducts = async (searchQuery) => {
    setProductSearching(true);
    try {
      const params = searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : '';
      const res = await adminApi.get(`/productos${params}`);
      const items = res.data ?? [];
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
    if (!productQuery.trim()) {
      setProductResults([]);
      return () => {};
    }

    const timer = setTimeout(() => fetchProducts(productQuery), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productQuery, productos]);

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

  const updateCantidad = (index, value) => {
    const parsed = parseInt(value, 10);
    const cantidad = Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;

    setProductos((prev) => prev.map((p, i) => (i === index ? { ...p, cantidad } : p)));
    setErrors((prev) => {
      const key = `productos.${index}.cantidad`;
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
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

      const res = await adminApi.post('/ventas', payload);

      const ventaId = res.data?.id_venta;
      if (ventaId) {
        toast.success('Venta registrada exitosamente', {
          action: {
            label: 'Generar PDF',
            onClick: async () => {
              try {
                const detailRes = await adminApi.get(`/ventas/${ventaId}`);
                await downloadSalePdf(detailRes.data);
              } catch {
                toast.error('Error al generar el PDF');
              }
            },
          },
        });
      } else {
        toast.success('Venta registrada exitosamente');
      }

      navigate('/admin/ventas', {
        state: { success: 'Venta registrada exitosamente' },
      });
    } catch (err) {
      toast.error(err.message || 'Error al registrar la venta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/admin/ventas')}
          className="inline-flex cursor-pointer items-center justify-center rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          aria-label="Volver a ventas"
        >
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="text-balance text-lg font-bold text-gray-900">Nueva venta</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Client */}
        <fieldset className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4">
          <legend className="px-2 text-sm font-medium text-gray-700">Cliente</legend>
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

        {/* Products */}
        <fieldset className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4">
          <legend className="px-2 text-sm font-medium text-gray-700">Productos</legend>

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
                placeholder="Buscar producto por nombre..."
                className="min-h-11 w-full cursor-text rounded-lg border border-gray-300 pl-10 pr-3 text-base text-gray-900 placeholder:text-gray-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
              />
              <div className="absolute inset-y-0 left-0 flex items-center pl-3">
                {productSearching ? (
                  <Loader2
                    className="size-4 text-gray-400"
                    style={{ animation: 'spin 600ms linear infinite' }}
                  />
                ) : (
                  <Search className="size-4 text-gray-400" />
                )}
              </div>
            </div>

            {productDropdownOpen && (
              <div className="absolute top-full z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                {productResults.length === 0 && !productSearching && (
                  <p className="px-3 py-2 text-sm text-gray-500">No se encontraron productos</p>
                )}
                {productResults.map((product) => (
                  <button
                    key={product.id_producto}
                    type="button"
                    onClick={() => addProduct(product)}
                    className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left hover:bg-gray-100"
                  >
                    <span className="text-sm font-medium text-gray-900">
                      {product.nombre_producto}
                    </span>
                    <span className="text-xs tabular-nums text-gray-500">
                      Stock: {product.stock} · {formatCurrency(product.precio)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {errors.productos && <p className="text-sm text-red-600">{errors.productos}</p>}

          {productos.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                      Producto
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">
                      P. unitario
                    </th>
                    <th className="w-24 px-3 py-2 text-center text-xs font-medium text-gray-500">
                      Cantidad
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">
                      Subtotal
                    </th>
                    <th className="w-10 px-3 py-2">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {productos.map((p, i) => {
                    const cantidadError = errors[`productos.${i}.cantidad`];
                    return (
                      <tr key={p.id_producto}>
                        <td className="px-3 py-2">
                          <span className="text-sm text-gray-900">{p.nombre_producto}</span>
                          <span className="ml-1 text-xs tabular-nums text-gray-400">
                            (stock: {p.stock})
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-sm tabular-nums text-gray-700">
                          {formatCurrency(p.precio)}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={1}
                            max={p.stock}
                            value={p.cantidad}
                            onChange={(e) => updateCantidad(i, e.target.value)}
                            className={`w-full cursor-text rounded border px-2 py-1 text-center text-sm tabular-nums ${
                              cantidadError
                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                : 'border-gray-300 focus:border-gray-500 focus:ring-gray-500'
                            } focus:outline-none focus:ring-1`}
                          />
                          {cantidadError && (
                            <p className="mt-0.5 text-xs text-red-600">{cantidadError}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium text-gray-900">
                          <CurrencyAmount value={p.precio * p.cantidad} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeProduct(i)}
                            className="cursor-pointer rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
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

        {/* Payment */}
        <fieldset className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4">
          <legend className="px-2 text-sm font-medium text-gray-700">Pago</legend>

          <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
            <span className="text-sm font-medium text-gray-700">Total</span>
            <CurrencyAmount value={total} className="text-xl font-bold text-gray-900" />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-gray-700">Tipo de pago</span>
            <div className="flex gap-4">
              {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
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
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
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

          {tipoPago === 'A' && (
            <Input
              label="Abono inicial"
              id="monto_abono"
              name="monto_abono"
              type="number"
              step="0.01"
              min={0}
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
              className="tabular-nums"
            />
          )}
          {tipoPago === 'A' && total > 0 && (
            <p className="inline-flex items-center gap-1 text-xs text-gray-500">
              Mínimo 50% del total: <CurrencyAmount value={minAbono} className="font-medium" />
            </p>
          )}
        </fieldset>

        {/* Documentos */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-medium text-gray-400">Documentos</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <button
            type="button"
            disabled={productos.length === 0}
            onClick={async () => {
              try {
                await downloadCotizacionPdf({ cliente: selectedClient, productos });
              } catch {
                toast.error('Error al generar la cotización');
              }
            }}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="size-4" />
            Descargar cotización
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/admin/ventas')}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          >
            Cancelar
          </button>
          <Button type="submit" loading={loading}>
            Registrar venta
          </Button>
        </div>
      </form>
    </div>
  );
}

export default NewSalePage;
