import { Link } from 'react-router-dom';
import { ImageOff, ShoppingCart } from 'lucide-react';
import { formatPrice, getCategoryLabel, getProductSlug } from '../lib/catalog';
import { cn } from '../lib/cn';

function ProductCard({ product, onAddToCart }) {
  const outOfStock = product.stock === 0 || product.stock === null;

  return (
    <Link to={`/producto/${getProductSlug(product)}`} className="group cursor-pointer">
      <div
        className={cn(
          'overflow-hidden rounded-xl border border-slate-200 bg-white transition-[transform,box-shadow] duration-200 ease-out',
          outOfStock ? 'opacity-70' : 'group-hover:-translate-y-0.5 group-hover:shadow-md',
        )}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
          {product.imagen_url ? (
            <img
              src={product.imagen_url}
              alt={product.nombre_producto}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-300">
              <ImageOff className="size-8" />
            </div>
          )}

          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
                Agotado
              </span>
            </div>
          )}

          {onAddToCart && !outOfStock && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-200 ease-out group-hover:pointer-events-auto group-hover:translate-y-0">
              <button
                type="button"
                aria-label={`Agregar ${product.nombre_producto} al carrito`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onAddToCart(product, 1);
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 bg-primary py-2 text-xs font-semibold text-white hover:bg-primary-dark active:bg-primary-dark"
              >
                <ShoppingCart className="size-3.5" />
                Agregar
              </button>
            </div>
          )}
        </div>

        <div className="p-3">
          <p className="text-xs text-slate-500">{getCategoryLabel(product.tipo)}</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 line-clamp-2">
            {product.nombre_producto}
          </p>
          <p className="mt-1 text-sm font-bold tabular-nums text-primary">
            {formatPrice(product.precio)}
          </p>
        </div>
      </div>
    </Link>
  );
}

export default ProductCard;
