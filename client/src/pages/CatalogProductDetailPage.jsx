import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Dialog as BaseDialog } from '@base-ui-components/react/dialog';
import { ChevronRight, Minus, Plus, Tag, Truck, X } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ProductCard from '../components/ProductCard';
import Skeleton from '../components/ui/Skeleton';
import { publicApi } from '../lib/api';
import { cn } from '../lib/cn';
import {
  formatPrice,
  getCategoryLabel,
  getProductIdFromSlug,
  getProductImages,
  getProductSpecs,
  getProductUsageFlags,
} from '../lib/catalog';
import { CurrencyAmount } from '../lib/currency';

const pageVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const sectionVariants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1] },
  },
};

// Emil Kowalski-style ease for image slide transitions
const SLIDE_EASE = [0.32, 0.72, 0, 1];

const slideVariants = {
  enter: (direction) => ({
    x: direction > 0 ? '60%' : '-60%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.4, ease: SLIDE_EASE },
  },
  exit: (direction) => ({
    x: direction > 0 ? '-60%' : '60%',
    opacity: 0,
    transition: { duration: 0.3, ease: SLIDE_EASE },
  }),
};

function StockIndicator({ stock }) {
  if (stock === 0) {
    return (
      <div className="inline-flex items-center gap-2 text-sm font-medium text-rose-600">
        <span className="size-2 rounded-full bg-rose-600" aria-hidden="true" />
        Agotado
      </div>
    );
  }
  if (stock < 5) {
    return (
      <div className="inline-flex items-center gap-2 text-sm font-medium text-amber-600">
        <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
        <span>
          {stock === 1 ? 'Última' : 'Últimas'} <span className="tabular-nums">{stock}</span>{' '}
          {stock === 1 ? 'unidad' : 'unidades'}
        </span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600">
      <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
      <span>
        <span className="tabular-nums">{stock}</span> disponibles
      </span>
    </div>
  );
}

function QuantityStepper({ value, onChange, min = 1, max = Infinity, disabled = false }) {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div className="inline-flex items-center rounded-full border border-slate-200">
      <button
        type="button"
        onClick={() => onChange(Math.max(value - 1, min))}
        disabled={!canDecrease}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
        aria-label="Disminuir cantidad"
      >
        <Minus className="size-4" />
      </button>
      <NumberFlow
        value={value}
        className="min-w-10 text-center text-base font-semibold text-slate-900"
      />
      <button
        type="button"
        onClick={() => onChange(Math.min(value + 1, max))}
        disabled={!canIncrease}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
        aria-label="Aumentar cantidad"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

function DetailLoadingState() {
  return (
    <main className="content-container py-6 pb-24 lg:pb-6">
      <div className="mb-6 flex items-center gap-1.5">
        <Skeleton className="h-4 w-12 rounded" />
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-16 rounded" />
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-40 rounded" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-12">
        <Skeleton className="aspect-square rounded-2xl" />
        <div className="flex flex-col gap-5">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-9 w-3/4 rounded-lg" />
          <Skeleton className="h-10 w-40 rounded-lg" />
          <Skeleton className="h-4 w-28 rounded" />
          <div className="h-px bg-slate-100" />
          <Skeleton className="h-10 w-32 rounded-full" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>
    </main>
  );
}

function DetailErrorState({ message }) {
  return (
    <main className="content-container py-10">
      <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center">
        <p className="text-sm text-rose-700">{message}</p>
        <Link
          to="/"
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-white transition-[background-color] duration-150 ease-out hover:bg-primary-dark"
        >
          Volver al catálogo
        </Link>
      </div>
    </main>
  );
}

function CatalogProductDetailPage() {
  const { slug } = useParams();
  const id = getProductIdFromSlug(slug);
  const { cartQuantities, onAddToCart, onOpenCart, setActiveType } = useOutletContext();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imageZoomed, setImageZoomed] = useState(false);
  const [slideDirection, setSlideDirection] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchProductDetail() {
      setLoading(true);
      setError('');
      setRelatedProducts([]);

      try {
        const detailResponse = await publicApi.get(`/catalogo/${id}`);
        if (cancelled) return;

        const nextProduct = detailResponse.data;
        setProduct(nextProduct);

        const firstImage = getProductImages(nextProduct)[0];
        setSelectedImageId(firstImage?.id ?? null);
        setSelectedQuantity(1);

        try {
          const relatedResponse = await publicApi.get(
            `/catalogo?tipo=${nextProduct.tipo}&limit=4&exclude=${nextProduct.id_producto}`,
          );

          if (!cancelled) {
            setRelatedProducts(relatedResponse.data ?? []);
          }
        } catch {
          if (!cancelled) {
            setRelatedProducts([]);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'No se pudo cargar el detalle del producto');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProductDetail();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const images = useMemo(() => getProductImages(product), [product]);
  const selectedImage = images.find((image) => image.id === selectedImageId) || images[0] || null;
  const specs = useMemo(() => getProductSpecs(product), [product]);
  const usageFlags = useMemo(() => getProductUsageFlags(product), [product]);
  const quantityInCart = product ? cartQuantities[product.id_producto] || 0 : 0;
  const stock = Math.max(Number(product?.stock) || 0, 0);
  const availableToAdd = Math.max(stock - quantityInCart, 0);
  const isSoldOut = stock === 0;

  let addToCartLabel = 'Añadir al carrito';
  if (isSoldOut) {
    addToCartLabel = 'Producto agotado';
  } else if (availableToAdd === 0) {
    addToCartLabel = 'Límite alcanzado';
  }

  useEffect(() => {
    if (availableToAdd === 0) {
      setSelectedQuantity(1);
      return;
    }
    setSelectedQuantity((current) => Math.min(Math.max(current, 1), availableToAdd));
  }, [availableToAdd]);

  const selectImage = useCallback(
    (newId) => {
      if (newId === selectedImageId) return;
      const currentIndex = images.findIndex((img) => img.id === selectedImageId);
      const newIndex = images.findIndex((img) => img.id === newId);
      setSlideDirection(newIndex > currentIndex ? 1 : -1);
      setSelectedImageId(newId);
    },
    [images, selectedImageId],
  );

  const goPrevImage = useCallback(() => {
    if (images.length <= 1) return;
    const currentIndex = images.findIndex((img) => img.id === selectedImageId);
    const prev = images[(currentIndex - 1 + images.length) % images.length];
    setSlideDirection(-1);
    setSelectedImageId(prev.id);
  }, [images, selectedImageId]);

  const goNextImage = useCallback(() => {
    if (images.length <= 1) return;
    const currentIndex = images.findIndex((img) => img.id === selectedImageId);
    const next = images[(currentIndex + 1) % images.length];
    setSlideDirection(1);
    setSelectedImageId(next.id);
  }, [images, selectedImageId]);

  useEffect(() => {
    if (!lightboxOpen || images.length <= 1) return undefined;
    const handleKey = (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setImageZoomed(false);
        goPrevImage();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setImageZoomed(false);
        goNextImage();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, images.length, goPrevImage, goNextImage]);

  useEffect(() => {
    if (!lightboxOpen) setImageZoomed(false);
  }, [lightboxOpen, selectedImageId]);

  if (loading) {
    return <DetailLoadingState />;
  }

  if (error || !product) {
    return <DetailErrorState message={error || 'Producto no encontrado'} />;
  }

  const handleBreadcrumbCategoryClick = () => {
    if (setActiveType) setActiveType(product.tipo);
  };

  return (
    <>
      <motion.main
        variants={pageVariants}
        initial="hidden"
        animate="show"
        className="content-container py-6 pb-28 lg:pb-10"
      >
        {/* Breadcrumb */}
        <motion.nav
          variants={sectionVariants}
          className="mb-6 flex items-center gap-1.5 text-sm text-slate-500"
          aria-label="Navegación"
        >
          <Link to="/" className="transition-colors duration-150 ease-out hover:text-slate-900">
            Inicio
          </Link>
          <ChevronRight className="size-3.5 text-slate-300" aria-hidden="true" />
          <Link
            to="/productos"
            onClick={handleBreadcrumbCategoryClick}
            className="transition-colors duration-150 ease-out hover:text-slate-900"
          >
            {getCategoryLabel(product.tipo)}
          </Link>
          <ChevronRight className="size-3.5 text-slate-300" aria-hidden="true" />
          <span className="truncate font-medium text-slate-900">{product.nombre_producto}</span>
        </motion.nav>

        {/* Main grid */}
        <motion.section
          variants={sectionVariants}
          className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-12"
        >
          {/* Image column — vertical thumbnail strip + main image with side arrows */}
          <div className="flex flex-col-reverse gap-4 lg:flex-row">
            {images.length > 1 && (
              <div className="no-scrollbar flex gap-3 overflow-x-auto px-1 py-1 lg:w-24 lg:flex-col lg:overflow-y-auto">
                {images.map((image) => {
                  const isActive = image.id === selectedImage?.id;
                  return (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => selectImage(image.id)}
                      onMouseEnter={() => selectImage(image.id)}
                      className={cn(
                        'aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-2xl bg-slate-50 lg:w-full',
                        'transition-[box-shadow,transform] duration-200 ease-out',
                        isActive
                          ? 'ring-2 ring-primary'
                          : 'ring-1 ring-slate-200 hover:-translate-y-0.5 hover:ring-slate-400',
                      )}
                      aria-label={image.alt}
                    >
                      <img src={image.url} alt={image.alt} className="h-full w-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
            <div className="flex-1">
              {selectedImage ? (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  aria-label="Ver imagen en grande"
                >
                  <AnimatePresence initial={false} mode="popLayout" custom={slideDirection}>
                    <motion.img
                      key={selectedImage.id}
                      src={selectedImage.url}
                      alt={selectedImage.alt}
                      custom={slideDirection}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="absolute inset-0 h-full w-full object-contain p-8"
                    />
                  </AnimatePresence>
                </button>
              ) : (
                <div className="flex aspect-square items-center justify-center rounded-2xl bg-slate-50 text-sm text-slate-400">
                  Sin imagen disponible
                </div>
              )}
            </div>
          </div>

          {/* Info column */}
          <div className="flex flex-col gap-5 lg:sticky lg:top-[88px] lg:self-start">
            <Badge variant={product.tipo} className="self-start">
              {getCategoryLabel(product.tipo)}
            </Badge>

            <h1 className="text-balance text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
              {product.nombre_producto}
            </h1>

            <p className="text-4xl font-bold tabular-nums text-slate-900">
              {formatPrice(product.precio)}
            </p>

            <StockIndicator stock={stock} />

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700">Cantidad</span>
              <QuantityStepper
                value={selectedQuantity}
                onChange={setSelectedQuantity}
                min={1}
                max={Math.max(availableToAdd, 1)}
                disabled={availableToAdd === 0}
              />
            </div>

            <Button
              type="button"
              onClick={() => onAddToCart(product, selectedQuantity)}
              disabled={isSoldOut || availableToAdd === 0}
              className="w-full rounded-xl py-3.5 text-base"
            >
              {addToCartLabel}
            </Button>

            {quantityInCart > 0 && (
              <button
                type="button"
                onClick={onOpenCart}
                className="-mt-2 inline-flex cursor-pointer items-center gap-1 self-start text-sm font-medium text-primary transition-colors duration-150 ease-out hover:text-primary-dark"
              >
                Ver carrito (<NumberFlow value={quantityInCart} />)
              </button>
            )}

            <div className="mt-2 flex flex-col gap-2.5 text-sm text-slate-600">
              <div className="flex items-center gap-2.5">
                <Truck className="size-4 text-slate-400" aria-hidden="true" />
                <span>Entrega en Veracruz y zona conurbada</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Tag className="size-4 text-slate-400" aria-hidden="true" />
                <span>Precio especial por volumen al mayoreo</span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Descripción */}
        {product.descripcion && (
          <motion.section variants={sectionVariants} className="mt-12">
            <h2 className="text-lg font-semibold text-slate-900">Descripción</h2>
            <p className="mt-3 max-w-2xl text-pretty text-base leading-7 text-slate-600">
              {product.descripcion}
            </p>
          </motion.section>
        )}

        {/* Detalles */}
        {specs.length > 0 && (
          <motion.section variants={sectionVariants} className="mt-10">
            <h2 className="text-lg font-semibold text-slate-900">Detalles</h2>
            <dl className="mt-4 max-w-md divide-y divide-slate-100">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <dt className="text-slate-500">{spec.label}</dt>
                  <dd className="text-right font-medium text-slate-900">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </motion.section>
        )}

        {/* Ideal para */}
        {usageFlags.length > 0 && (
          <motion.section variants={sectionVariants} className="mt-10">
            <h2 className="text-lg font-semibold text-slate-900">Ideal para</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {usageFlags.map((flag) => (
                <span
                  key={flag}
                  className="inline-flex items-center rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-medium text-slate-700"
                >
                  {flag}
                </span>
              ))}
            </div>
          </motion.section>
        )}

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <motion.section variants={sectionVariants} className="mt-16">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="text-balance text-2xl font-bold text-slate-900">
                También te puede interesar
              </h2>
              <Link
                to="/productos"
                onClick={handleBreadcrumbCategoryClick}
                className="shrink-0 text-sm font-medium text-primary transition-colors duration-150 ease-out hover:text-primary-dark"
              >
                Ver más →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard key={relatedProduct.id_producto} product={relatedProduct} />
              ))}
            </div>
          </motion.section>
        )}
      </motion.main>

      {/* Lightbox */}
      <BaseDialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <BaseDialog.Portal>
          <BaseDialog.Backdrop
            className={cn(
              'fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md',
              'transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
              'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
            )}
          />
          <BaseDialog.Popup
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setLightboxOpen(false);
              }
            }}
            className={cn(
              'fixed inset-0 z-[60] flex cursor-zoom-out items-center justify-center p-4 focus:outline-none sm:p-8',
              'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
              'data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0',
              'data-[ending-style]:scale-[0.96] data-[ending-style]:opacity-0',
            )}
          >
            <BaseDialog.Title className="sr-only">
              Vista ampliada: {product.nombre_producto}
            </BaseDialog.Title>
            <BaseDialog.Close
              className="absolute right-4 top-4 z-10 flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors duration-150 ease-out hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Cerrar vista ampliada"
            >
              <X className="size-5" />
            </BaseDialog.Close>

            {selectedImage && (
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
              <img
                src={selectedImage.url}
                alt={selectedImage.alt}
                onClick={(event) => {
                  event.stopPropagation();
                  setImageZoomed((prev) => !prev);
                }}
                className={cn(
                  'max-h-[85dvh] max-w-[min(90vw,1100px)] rounded-2xl object-contain shadow-2xl',
                  'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                  imageZoomed ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in',
                )}
              />
            )}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>

      {/* Sticky mobile CTA bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-100 bg-white/95 backdrop-blur-sm lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-col">
            <span className="text-xs text-slate-500">Total</span>
            <CurrencyAmount
              value={product.precio * selectedQuantity}
              className="text-base font-bold text-slate-900"
            />
          </div>
          <Button
            type="button"
            onClick={() => onAddToCart(product, selectedQuantity)}
            disabled={isSoldOut || availableToAdd === 0}
            className="flex-1 rounded-xl"
          >
            {addToCartLabel}
          </Button>
        </div>
      </div>
    </>
  );
}

export default CatalogProductDetailPage;
