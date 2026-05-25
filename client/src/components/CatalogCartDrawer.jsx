import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { ImageOff, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { getCategoryLabel, getProductSpecs } from '../lib/catalog';
import Button from './ui/Button';
import { cn } from '../lib/cn';
import { CurrencyAmount } from '../lib/currency';

function CatalogCartDrawer({
  open,
  items,
  summary,
  onClose,
  onIncrease,
  onDecrease,
  onRemove,
  onProceed,
}) {
  const hasItems = items.length > 0;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/30 transition-opacity duration-200 ease-out',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        className={cn(
          // Mobile: bottom sheet
          'fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl',
          // Desktop: right side drawer
          'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-md lg:rounded-l-3xl lg:rounded-r-none',
          // Animation
          'transition-transform duration-300 ease-drawer',
          open
            ? 'translate-y-0 lg:translate-x-0 lg:translate-y-0'
            : 'translate-y-full lg:translate-x-full lg:translate-y-0',
        )}
        aria-hidden={!open}
      >
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 lg:hidden"
        />
        <div className="flex items-center justify-between border-b border-slate-100 px-5 pb-4 pt-5 lg:pt-4">
          <div>
            <h2 className="inline-flex items-center gap-1 text-lg font-semibold text-slate-900">
              Carrito
              {hasItems && (
                <span className="inline-flex items-center">
                  (<NumberFlow value={items.length} />)
                </span>
              )}
            </h2>
            {!hasItems && <p className="text-sm text-slate-500">Tu carrito está vacío</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100"
            aria-label="Cerrar carrito"
          >
            <X className="size-4" />
          </button>
        </div>

        {hasItems ? (
          <div className="relative flex-1 overflow-hidden">
            <div className="no-scrollbar h-full divide-y divide-slate-100 overflow-y-auto">
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const specs = getProductSpecs(item);
                  const atStockCap = item.quantity >= item.stock;

                  return (
                    <motion.article
                      key={item.id_producto}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                      className="relative flex gap-3 px-5 py-4"
                    >
                      <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {item.imagen_url ? (
                          <img
                            src={item.imagen_url}
                            alt={item.nombre_producto}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-slate-300">
                            <ImageOff className="size-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-slate-500">
                          {getCategoryLabel(item.tipo)}
                        </p>
                        <h3 className="mt-1 line-clamp-2 pr-8 text-sm font-semibold text-slate-900">
                          {item.nombre_producto}
                        </h3>
                        {specs.length > 0 && (
                          <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                            {specs.map((s) => `${s.label}: ${s.value}`).join(' · ')}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center rounded-full bg-slate-100">
                            <button
                              type="button"
                              onClick={() => onDecrease(item.id_producto)}
                              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-200"
                              aria-label="Disminuir cantidad"
                            >
                              <Minus className="size-4" />
                            </button>
                            <NumberFlow
                              value={item.quantity}
                              className="min-w-8 text-center text-sm font-semibold text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => onIncrease(item.id_producto)}
                              disabled={atStockCap}
                              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-200 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                              aria-label="Aumentar cantidad"
                            >
                              <Plus className="size-4" />
                            </button>
                          </div>

                          <CurrencyAmount
                            value={item.precio}
                            className="text-sm font-semibold text-slate-900"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(item.id_producto)}
                        className="absolute right-5 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-150 ease-out hover:bg-red-50 hover:text-red-600"
                        aria-label="Quitar producto"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-white [-webkit-mask-image:linear-gradient(to_bottom,black,transparent)] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-4 bg-white [-webkit-mask-image:linear-gradient(to_top,black,transparent)] [mask-image:linear-gradient(to_top,black,transparent)]" />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-slate-100">
              <ShoppingBag className="size-7 text-slate-400" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">Tu carrito está vacío</p>
            <p className="mt-1 text-pretty text-xs text-slate-500">
              Explora el catálogo para agregar productos
            </p>
          </div>
        )}

        <div
          className="space-y-3 border-t border-slate-100 px-5 py-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Piezas</span>
            <NumberFlow value={summary.totalItems} className="font-medium text-slate-900" />
          </div>
          <div className="flex items-end justify-between">
            <span className="text-sm text-slate-500">Total</span>
            <CurrencyAmount value={summary.total} className="text-2xl font-bold text-slate-900" />
          </div>
          <Button
            type="button"
            onClick={onProceed}
            disabled={!hasItems}
            className="w-full rounded-2xl"
          >
            Continuar
          </Button>
        </div>
      </aside>
    </>
  );
}

export default CatalogCartDrawer;
