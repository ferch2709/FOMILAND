import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { ExternalLink, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../lib/api';
import { productSchema } from '../../schemas/productSchema';
import { getProductSlug } from '../../lib/catalog';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import { cn } from '../../lib/cn';
import ProductFormFields from './ProductFormFields';

const initialForm = {
  nombre_producto: '',
  descripcion: '',
  precio: '',
  stock: '0',
  oculto: false,
  tipo: null,
  tamano: null,
  coloreado: null,
  temporada: '',
  personaje: '',
  didactico: false,
  termoformado: false,
  molde: false,
  pliegos: false,
  mural: false,
  grado: null,
  tipo_libro: null,
  editorial: '',
  tipo_didactico: '',
  talla: null,
};

function ProductFormDrawer({ open, onOpenChange, productId = null, onSaved }) {
  const isEdit = productId != null;

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  // Reset form when drawer closes so reopening starts fresh.
  useEffect(() => {
    if (!open) {
      setForm(initialForm);
      setErrors({});
      setGallery((prev) => {
        prev.forEach((item) => {
          if (item.kind === 'new' && item.url) URL.revokeObjectURL(item.url);
        });
        return [];
      });
    }
  }, [open]);

  // Fetch product when opening in edit mode.
  useEffect(() => {
    if (!open || !isEdit) return undefined;

    let canceled = false;
    setFetching(true);

    (async () => {
      try {
        const res = await adminApi.get(`/productos/${productId}`);
        const product = res.data;
        if (!product || canceled) return;

        setForm({
          nombre_producto: product.nombre_producto ?? '',
          descripcion: product.descripcion ?? '',
          precio: product.precio != null ? String(product.precio) : '',
          stock: product.stock != null ? String(product.stock) : '0',
          oculto: product.oculto ?? false,
          tipo: product.tipo ?? null,
          tamano: product.subcategoria?.tamano ?? null,
          coloreado: product.subcategoria?.coloreado ?? null,
          temporada: product.subcategoria?.temporada ?? '',
          personaje: product.subcategoria?.personaje ?? '',
          didactico: product.subcategoria?.didactico ?? false,
          termoformado: product.subcategoria?.termoformado ?? false,
          molde: product.subcategoria?.molde ?? false,
          pliegos: product.subcategoria?.pliegos ?? false,
          mural: product.subcategoria?.mural ?? false,
          grado: product.subcategoria?.grado ?? null,
          tipo_libro: product.subcategoria?.tipo_libro ?? null,
          editorial: product.subcategoria?.editorial ?? '',
          tipo_didactico: product.subcategoria?.tipo_didactico ?? '',
          talla: product.subcategoria?.talla ?? null,
        });

        if (Array.isArray(product.imagenes) && product.imagenes.length > 0) {
          setGallery(
            product.imagenes.map((img) => ({
              key: `existing-${img.id ?? img.storage_path}`,
              kind: 'existing',
              url: img.url,
              storagePath: img.storage_path,
            })),
          );
        } else if (product.imagen_url) {
          setGallery([
            {
              key: `existing-${product.imagen_url}`,
              kind: 'existing',
              url: product.imagen_url,
              storagePath: product.imagen,
            },
          ]);
        }
      } catch (err) {
        toast.error(err.message || 'No pudimos cargar el producto');
        if (!canceled) onOpenChange(false);
      } finally {
        if (!canceled) setFetching(false);
      }
    })();

    return () => {
      canceled = true;
    };
  }, [open, isEdit, productId, onOpenChange]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleTipoChange = (value) => {
    setForm((prev) => ({
      ...initialForm,
      nombre_producto: prev.nombre_producto,
      descripcion: prev.descripcion,
      precio: prev.precio,
      stock: prev.stock,
      oculto: prev.oculto,
      tipo: value,
    }));
    setErrors({});
  };

  // RN-10
  const handleColoreadoChange = (value) => {
    setForm((prev) => {
      const next = { ...prev, coloreado: value };
      if (value === 'A' && (prev.tamano === 'CH' || prev.tamano === 'D')) {
        next.tamano = null;
      }
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.coloreado;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const result = productSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    if (gallery.length === 0) {
      setErrors((prev) => ({ ...prev, gallery: 'Se requiere al menos una imagen del producto' }));
      return;
    }

    setLoading(true);

    try {
      const payload = new FormData();
      Object.entries(result.data).forEach(([key, val]) => {
        if (val !== null && val !== undefined) payload.append(key, val);
      });

      // Reconcile gallery → existingPaths / newFiles / positions
      const existingPaths = [];
      const newFiles = [];
      const positions = [];
      let cursor = 0;
      gallery.forEach((item) => {
        if (item.kind === 'existing') {
          existingPaths.push(item.storagePath);
        } else {
          positions.push(cursor);
          newFiles.push(item.file);
        }
        cursor += 1;
      });

      if (isEdit) {
        payload.append('imagenes_existentes', JSON.stringify(existingPaths));
        if (newFiles.length > 0) {
          newFiles.forEach((file) => payload.append('imagenes', file));
          payload.append('imagenes_nuevas_posiciones', JSON.stringify(positions));
        }
        await adminApi.put(`/productos/${productId}`, payload);
        toast.success('Producto actualizado');
      } else {
        // Create flow: solo hay files nuevos, no existing
        newFiles.forEach((file) => payload.append('imagenes', file));
        await adminApi.post('/productos', payload);
        toast.success('Producto creado');
      }

      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err.message || 'Error al guardar');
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
            // Desktop: right side drawer
            'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-xl lg:rounded-none lg:rounded-l-3xl',
            // Animation
            'transition-transform duration-300 ease-drawer',
            'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
            'lg:data-[starting-style]:translate-y-0 lg:data-[ending-style]:translate-y-0',
            'lg:data-[starting-style]:translate-x-full lg:data-[ending-style]:translate-x-full',
          )}
        >
          {/* Drag handle (mobile only) */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 lg:hidden"
          />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <Dialog.Title className="text-base font-bold text-slate-900">
                {isEdit ? 'Editar producto' : 'Nuevo producto'}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500">
                {isEdit
                  ? 'Actualiza los datos y guarda los cambios'
                  : 'Completa los campos para agregarlo al inventario'}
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
            id="product-form-drawer"
            onSubmit={handleSubmit}
            className="no-scrollbar flex-1 overflow-y-auto px-6 py-5"
          >
            {fetching ? (
              <div className="flex flex-col gap-4">
                <Skeleton className="h-11 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="h-11 rounded-lg" />
                  <Skeleton className="h-11 rounded-lg" />
                </div>
                <Skeleton className="h-11 w-full rounded-lg" />
                <Skeleton className="h-40 w-full rounded-lg" />
              </div>
            ) : (
              <ProductFormFields
                form={form}
                errors={errors}
                gallery={gallery}
                onGalleryChange={setGallery}
                onUpdateField={updateField}
                onTipoChange={handleTipoChange}
                onColoreadoChange={handleColoreadoChange}
                isEdit={isEdit}
              />
            )}
          </form>

          {/* Footer actions */}
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            {isEdit ? (
              <a
                href={`/producto/${getProductSlug({ id_producto: productId, nombre_producto: form.nombre_producto })}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
              >
                <ExternalLink className="size-4" />
                Ver en catálogo
              </a>
            ) : (
              <span />
            )}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
              >
                Cancelar
              </button>
              <Button
                type="submit"
                form="product-form-drawer"
                loading={loading}
                disabled={fetching}
                className="rounded-xl"
              >
                {isEdit ? 'Guardar cambios' : 'Guardar producto'}
              </Button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default ProductFormDrawer;
