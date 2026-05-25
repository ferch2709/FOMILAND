import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, ArrowDown, ArrowUpDown, Pencil, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import Badge from './ui/Badge';
import { PRODUCT_TYPES, FOAMI_SIZES, LIBRO_TIPOS, MANDIL_SIZES } from '../lib/constants';
import { adminApi } from '../lib/api';
import { formatPrice } from '../lib/catalog';

const SORTABLE_COLUMNS = [
  { key: 'nombre_producto', label: 'Nombre', align: 'left' },
  { key: 'tipo', label: 'Tipo', align: 'left' },
  { key: 'detalle_inventario', label: 'Detalle', align: 'left' },
  { key: 'precio', label: 'Precio', align: 'right' },
  { key: 'stock', label: 'Stock', align: 'right' },
  { key: 'oculto', label: 'Estado', align: 'left' },
];

const rowVariants = {
  hidden: { opacity: 0, y: 6 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] },
  },
};

function SortIcon({ column, sortKey, sortDir }) {
  if (sortKey !== column)
    return (
      <ArrowUpDown className="size-3.5 text-gray-400 transition-transform duration-150 ease-out" />
    );
  return sortDir === 'asc' ? (
    <ArrowUp className="size-3.5 text-gray-700 transition-transform duration-150 ease-out" />
  ) : (
    <ArrowDown className="size-3.5 text-gray-700 transition-transform duration-150 ease-out" />
  );
}

function getProductDetailLabel(producto) {
  if (!producto.detalle_inventario) return '—';

  if (producto.tipo === 'F') {
    return FOAMI_SIZES[producto.detalle_inventario] || producto.detalle_inventario;
  }

  if (producto.tipo === 'L') {
    return LIBRO_TIPOS[producto.detalle_inventario] || producto.detalle_inventario;
  }

  if (producto.tipo === 'M') {
    return MANDIL_SIZES[producto.detalle_inventario] || producto.detalle_inventario;
  }

  return producto.detalle_inventario;
}

function sortProducts(items, key, dir) {
  if (!key) return items;
  return [...items].sort((a, b) => {
    let va = key === 'detalle_inventario' ? getProductDetailLabel(a) : a[key];
    let vb = key === 'detalle_inventario' ? getProductDetailLabel(b) : b[key];
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === 'string') {
      va = va.toLowerCase();
      vb = (vb || '').toLowerCase();
    }
    if (va < vb) return dir === 'asc' ? -1 : 1;
    if (va > vb) return dir === 'asc' ? 1 : -1;
    return 0;
  });
}

function ProductTable({ productos, onToggle, onEdit }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sorted = useMemo(
    () => sortProducts(productos, sortKey, sortDir),
    [productos, sortKey, sortDir],
  );

  const handleToggleVisibility = async (idProducto) => {
    try {
      const res = await adminApi.patch(`/productos/${idProducto}/visibility`);
      onToggle(idProducto, res.oculto);
      toast.success(res.oculto ? 'Producto oculto' : 'Producto visible');
    } catch (err) {
      toast.error(err.message || 'Error al cambiar visibilidad');
    }
  };

  return (
    <div className="no-scrollbar overflow-x-auto">
      <table className="min-w-full">
        <thead>
          <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
            <th className="px-5 py-3 text-left lg:px-6">Producto</th>
            {SORTABLE_COLUMNS.filter((c) => c.key !== 'nombre_producto').map(
              ({ key, label, align }) => (
                <th key={key} className={`px-5 py-3 text-${align}`}>
                  <button
                    type="button"
                    onClick={() => handleSort(key)}
                    className={`inline-flex cursor-pointer items-center gap-1 ${align === 'right' ? 'ml-auto' : ''}`}
                  >
                    {label}
                    <SortIcon column={key} sortKey={sortKey} sortDir={sortDir} />
                  </button>
                </th>
              ),
            )}
            <th className="w-24 px-5 py-3 text-right lg:px-6">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => (
            <motion.tr
              key={p.id_producto}
              variants={rowVariants}
              className={`cursor-pointer border-b border-slate-50 last:border-0 transition-colors duration-150 ease-out hover:bg-slate-50/60 ${p.oculto ? 'opacity-60' : ''}`}
              onClick={() => onEdit?.(p.id_producto)}
            >
              <td className="px-5 py-4 lg:px-6">
                <div className="flex items-center gap-3">
                  {p.imagen_url ? (
                    <img
                      src={p.imagen_url}
                      alt={p.nombre_producto}
                      className="size-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-100"
                    />
                  ) : (
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] text-slate-400">
                      Sin img
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {p.nombre_producto}
                    </p>
                    <p className="text-xs text-slate-400">
                      ID #{String(p.id_producto).padStart(4, '0')}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-4">
                <Badge variant={p.tipo}>{PRODUCT_TYPES[p.tipo] || p.tipo}</Badge>
              </td>
              <td className="px-5 py-4 text-sm text-slate-600">{getProductDetailLabel(p)}</td>
              <td className="px-5 py-4 text-right text-sm font-medium tabular-nums text-slate-900">
                {p.precio != null ? formatPrice(p.precio) : '—'}
              </td>
              <td className="px-5 py-4 text-right text-sm tabular-nums text-slate-600">
                {p.stock != null ? p.stock : '—'}
              </td>
              <td className="px-5 py-4">
                {p.oculto ? (
                  <Badge variant="oculto">Oculto</Badge>
                ) : (
                  <Badge variant="activo">Activo</Badge>
                )}
              </td>
              <td className="px-5 py-4 lg:px-6">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    aria-label={p.oculto ? 'Mostrar en catálogo' : 'Ocultar del catálogo'}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleVisibility(p.id_producto);
                    }}
                  >
                    {p.oculto ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit?.(p.id_producto);
                    }}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Editar producto"
                  >
                    <Pencil className="size-4" />
                  </button>
                </div>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ProductTable;
