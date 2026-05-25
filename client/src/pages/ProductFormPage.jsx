import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Package } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../lib/api';
import { productSchema } from '../schemas/productSchema';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import ProductFormFields from '../components/admin/ProductFormFields';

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

function ProductFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [gallery, setGallery] = useState([]);

  // Revoke object URLs for any "new" items when unmounting
  useEffect(
    () => () => {
      gallery.forEach((item) => {
        if (item.kind === 'new' && item.url) URL.revokeObjectURL(item.url);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    let canceled = false;

    async function fetchProduct() {
      setFetching(true);
      setFetchError('');

      try {
        const response = await adminApi.get(`/productos/${id}`);
        const product = response.data;

        if (!product) throw new Error('Producto no encontrado');
        if (canceled) return;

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
        if (!canceled) setFetchError(err.message || 'Error al cargar producto');
      } finally {
        if (!canceled) setFetching(false);
      }
    }

    fetchProduct();
    return () => {
      canceled = true;
    };
  }, [id]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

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

      // Reconcile gallery → existingPaths / newFiles / positions (preserva orden visual)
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

      payload.append('imagenes_existentes', JSON.stringify(existingPaths));
      if (newFiles.length > 0) {
        newFiles.forEach((file) => payload.append('imagenes', file));
        payload.append('imagenes_nuevas_posiciones', JSON.stringify(positions));
      }

      await adminApi.put(`/productos/${id}`, payload);

      navigate('/admin/inventario', {
        state: { success: 'Producto actualizado' },
      });
    } catch (err) {
      toast.error(err.message || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-slate-100 bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/inventario"
              className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
              aria-label="Volver"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Package className="size-4" />
            </span>
            <div>
              <h1 className="text-base font-bold text-slate-900">Editar producto</h1>
              <p className="text-xs text-slate-500">Actualiza los datos y guarda los cambios</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          {fetching && (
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
          )}

          {fetchError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {fetchError}
            </div>
          )}

          {!fetching && !fetchError && (
            <form id="product-edit-form" onSubmit={handleSubmit}>
              <ProductFormFields
                form={form}
                errors={errors}
                gallery={gallery}
                onGalleryChange={setGallery}
                onUpdateField={updateField}
                onTipoChange={(value) => updateField('tipo', value)}
                onColoreadoChange={handleColoreadoChange}
                isEdit
              />
            </form>
          )}
        </div>

        {/* Footer actions */}
        {!fetching && !fetchError && (
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
            >
              Cancelar
            </button>
            <Button type="submit" form="product-edit-form" loading={loading} className="rounded-xl">
              Guardar cambios
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductFormPage;
