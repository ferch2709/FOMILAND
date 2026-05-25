import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import { Trophy } from 'lucide-react';
import Skeleton from '../../ui/Skeleton';
import Badge from '../../ui/Badge';
import { CurrencyAmount } from '../../../lib/currency';

const TIPO_LABEL = { F: 'Foami', L: 'Libros', D: 'Didácticos', M: 'Mandiles' };

function TopProductsTable({ data, loading, error, rangeLabel }) {
  const navigate = useNavigate();

  const handleRowClick = (idProducto) => {
    navigate(`/admin/inventario?producto=${idProducto}`);
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-100 bg-white">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 lg:px-6">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
          <Trophy className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-slate-900">Productos más vendidos</h2>
          <p className="text-xs text-slate-500">
            {rangeLabel ? `Últimos ${rangeLabel.toLowerCase()}` : 'Ordenados por ingresos'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 p-5 lg:p-6">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-6 rounded" />
              <Skeleton className="h-4 flex-1 rounded" />
              <Skeleton className="h-4 w-16 rounded" />
              <Skeleton className="h-4 w-24 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-600 lg:m-6">
          {error}
        </div>
      ) : (data || []).length === 0 ? (
        <div className="m-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center lg:m-6">
          <p className="text-sm font-medium text-slate-700">Sin ventas en el periodo</p>
          <p className="mt-1 text-sm text-slate-500">
            Cuando registres ventas vas a ver el ranking aquí.
          </p>
        </div>
      ) : (
        <div className="no-scrollbar flex-1 overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                <th className="px-5 py-3 lg:px-6">#</th>
                <th className="px-5 py-3">Producto</th>
                <th className="px-5 py-3">Categoría</th>
                <th className="px-5 py-3 text-right">Unidades</th>
                <th className="px-5 py-3 text-right lg:px-6">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data || []).map((producto, index) => (
                <tr
                  key={producto.id_producto}
                  onClick={() => handleRowClick(producto.id_producto)}
                  className="cursor-pointer transition-colors duration-150 ease-out hover:bg-slate-50/60"
                >
                  <td className="px-5 py-3 text-sm tabular-nums text-slate-400 lg:px-6">
                    {String(index + 1).padStart(2, '0')}
                  </td>
                  <td className="px-5 py-3 text-sm font-semibold text-slate-900">
                    <p className="truncate">{producto.nombre_producto}</p>
                  </td>
                  <td className="px-5 py-3">
                    {producto.tipo ? (
                      <Badge variant={producto.tipo}>
                        {TIPO_LABEL[producto.tipo] || producto.tipo}
                      </Badge>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right text-sm tabular-nums text-slate-700">
                    <NumberFlow value={Number(producto.units) || 0} />
                  </td>
                  <td className="px-5 py-3 text-right text-sm font-semibold tabular-nums text-slate-900 lg:px-6">
                    <CurrencyAmount value={producto.revenue} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default memo(TopProductsTable);
