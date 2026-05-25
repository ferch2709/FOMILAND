import { useMemo, useState, useEffect } from 'react';
import { Package, Eye, EyeOff, Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from './ui/Dialog';
import Badge from './ui/Badge';
import {
  getProductImages,
  getProductSpecs,
  getProductUsageFlags,
  formatPrice,
  getCategoryLabel,
} from '../lib/catalog';
import { cn } from '../lib/cn';

function ProductDetailCard({ producto, open, onOpenChange, onToggleVisibility, onEdit }) {
  const specs = useMemo(() => (producto ? getProductSpecs(producto) : []), [producto]);
  const usageFlags = useMemo(() => (producto ? getProductUsageFlags(producto) : []), [producto]);
  const images = useMemo(() => (producto ? getProductImages(producto) : []), [producto]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    setSelectedImageIndex(0);
  }, [producto?.id_producto]);

  const selectedImage = images[selectedImageIndex] || images[0] || null;

  if (!producto) return null;

  const stock = Math.max(Number(producto?.stock) || 0, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-3xl p-0" showCloseButton>
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <DialogTitle className="text-lg font-semibold text-gray-900">
            Detalles del Producto
          </DialogTitle>
        </div>

        <div className="no-scrollbar max-h-[75vh] overflow-y-auto px-6 py-6">
          <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_18rem]">
            {/* Columna Izquierda: Imagen y Descripción */}
            <div className="space-y-4">
              <div className="mx-auto w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                <div className="relative flex aspect-[5/4] items-center justify-center sm:aspect-square md:aspect-[4/3]">
                  {selectedImage ? (
                    <img
                      src={selectedImage.url}
                      alt={selectedImage.alt || producto.nombre_producto}
                      className="absolute inset-0 h-full w-full object-contain p-4"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                      <Package className="size-16 opacity-50" />
                    </div>
                  )}
                </div>
              </div>

              {images.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {images.map((image, index) => {
                    const isActive = index === selectedImageIndex;
                    return (
                      <button
                        key={image.id ?? image.url}
                        type="button"
                        onClick={() => setSelectedImageIndex(index)}
                        className={cn(
                          'size-16 shrink-0 overflow-hidden rounded-lg bg-slate-50',
                          'transition-[box-shadow] duration-150 ease-out',
                          isActive
                            ? 'ring-2 ring-primary ring-offset-2'
                            : 'ring-1 ring-slate-200 hover:ring-slate-400',
                        )}
                        aria-label={`Ver imagen ${index + 1}`}
                      >
                        <img
                          src={image.url}
                          alt={image.alt || `Imagen ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {producto.descripcion && (
                <div>
                  <p className="text-xs font-medium text-gray-400 mb-3">Descripción</p>
                  <p className="text-pretty text-sm leading-relaxed text-gray-600">
                    {producto.descripcion}
                  </p>
                </div>
              )}
            </div>

            {/* Columna Derecha: Información Principal */}
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant={producto.tipo}>{getCategoryLabel(producto.tipo)}</Badge>
                  {producto.oculto ? (
                    <Badge
                      variant="oculto"
                      className="bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20"
                    >
                      <EyeOff className="mr-1 size-3" /> Oculto
                    </Badge>
                  ) : (
                    <Badge
                      variant="activo"
                      className="bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20"
                    >
                      <Eye className="mr-1 size-3" /> Activo
                    </Badge>
                  )}
                </div>

                <h3 className="text-balance text-2xl font-bold leading-tight text-gray-900">
                  {producto.nombre_producto}
                </h3>

                <div className="mt-4">
                  <p className="text-xs font-medium text-gray-400">Precio</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-gray-900">
                    {formatPrice(producto.precio)}
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-gray-100 bg-gray-50/80 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Stock disponible</span>
                  <span
                    className={`font-semibold tabular-nums ${stock < 5 ? 'text-rose-600' : 'text-emerald-700'}`}
                  >
                    {stock} uds
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">ID de Sistema</span>
                  <span className="font-medium tabular-nums text-gray-900">
                    #
                    {producto.id_producto?.toString().padStart(4, '0') ||
                      producto.id?.toString().padStart(4, '0') ||
                      '—'}
                  </span>
                </div>
                {specs.map((spec) => (
                  <div key={spec.label} className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-gray-500">{spec.label}</span>
                    <span className="text-right font-medium text-gray-900">{spec.value}</span>
                  </div>
                ))}
              </div>

              {usageFlags.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-400 mb-3">Ideal para</p>
                  <div className="flex flex-wrap gap-2">
                    {usageFlags.map((flag) => (
                      <span
                        key={flag}
                        className="inline-flex min-h-8 items-center rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 shadow-sm"
                      >
                        {flag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 bg-gray-50/50 px-6 py-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleVisibility) onToggleVisibility();
            }}
            className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-[background-color,color] duration-150 ease-out ${
              producto.oculto
                ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 hover:bg-amber-100'
                : 'bg-white text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50'
            }`}
          >
            {producto.oculto ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            {producto.oculto ? 'Mostrar producto' : 'Ocultar producto'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit?.(producto.id_producto || producto.id);
            }}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white shadow-sm transition-[background-color] duration-150 ease-out hover:bg-primary-dark"
          >
            <Pencil className="size-4" />
            Editar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ProductDetailCard;
