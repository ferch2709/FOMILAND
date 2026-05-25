import { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ImagePlus, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  PRODUCT_TYPES,
  FOAMI_SIZES,
  COLOREADO_OPTIONS,
  FOAMI_PERSONAJES,
  FOAMI_TEMPORADAS,
  LIBRO_TIPOS,
  GRADOS,
  GRADO_LABELS,
  MANDIL_SIZES,
} from '../../lib/constants';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { cn } from '../../lib/cn';

const MAX_GALLERY_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

const collapseMotion = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] },
  style: { overflow: 'hidden' },
};

const tipoOptions = Object.entries(PRODUCT_TYPES).map(([value, label]) => ({
  value,
  label,
}));

const coloreadoOptions = [
  { value: null, label: 'Elige el acabado' },
  ...Object.entries(COLOREADO_OPTIONS).map(([value, label]) => ({ value, label })),
];

const libroTipoOptions = [
  { value: null, label: 'Elige el tipo' },
  ...Object.entries(LIBRO_TIPOS).map(([value, label]) => ({ value, label })),
];

const gradoOptions = [
  { value: null, label: 'Elige el grado' },
  ...GRADOS.map((g) => ({ value: g, label: GRADO_LABELS[g] ?? `${g}°` })),
];

const mandilSizeOptions = [
  { value: null, label: 'Elige la talla' },
  ...Object.entries(MANDIL_SIZES).map(([value, label]) => ({ value, label })),
];

const checkboxFields = [
  { key: 'didactico', label: 'Didáctico' },
  { key: 'termoformado', label: 'Termoformado' },
  { key: 'molde', label: 'Molde' },
  { key: 'pliegos', label: 'Pliegos' },
  { key: 'mural', label: 'Mural' },
];

function ProductTypeSelector({ label, options, value, onChange, error, disabled = false }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-slate-700">{label}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {options.map((option) => {
          const checked = value === option.value;

          return (
            // eslint-disable-next-line jsx-a11y/label-has-associated-control
            <label
              key={option.value}
              className={`flex items-center gap-2 text-sm ${
                disabled ? 'cursor-not-allowed text-slate-400' : 'cursor-pointer text-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                className="cursor-pointer rounded disabled:cursor-not-allowed"
                onChange={() => {
                  if (!checked && !disabled) onChange(option.value);
                }}
              />
              {option.label}
            </label>
          );
        })}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </fieldset>
  );
}

function ImageGalleryField({ gallery, onChange }) {
  const inputRef = useRef(null);
  const count = gallery.length;
  const canAddMore = count < MAX_GALLERY_IMAGES;

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const remaining = MAX_GALLERY_IMAGES - gallery.length;
    if (remaining <= 0) {
      toast.error(`Máximo ${MAX_GALLERY_IMAGES} imágenes por producto`);
      return;
    }

    const accepted = [];
    for (const file of files.slice(0, remaining)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`Formato no permitido: ${file.name}`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast.error(`La imagen ${file.name} supera los 5 MB`);
        continue;
      }
      accepted.push({
        key: `new-${crypto.randomUUID()}`,
        kind: 'new',
        file,
        url: URL.createObjectURL(file),
      });
    }

    if (accepted.length > 0) {
      onChange([...gallery, ...accepted]);
    }

    if (files.length > remaining) {
      toast.warning(`Solo se agregaron ${remaining} imágenes (máx ${MAX_GALLERY_IMAGES})`);
    }
  };

  const handleRemove = (index) => {
    const removed = gallery[index];
    if (removed?.kind === 'new' && removed.url) {
      URL.revokeObjectURL(removed.url);
    }
    const next = gallery.filter((_, i) => i !== index);
    onChange(next);
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= gallery.length) return;
    const next = [...gallery];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-1.5">
      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
      <label className="flex items-center justify-between text-sm font-medium text-slate-700">
        <span>
          Imágenes del producto{' '}
          <span className="font-normal text-slate-400">
            ({count}/{MAX_GALLERY_IMAGES})
          </span>
        </span>
        {count > 0 && (
          <span className="text-xs font-normal text-slate-500">La primera se usa como portada</span>
        )}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {count === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-slate-500 transition-colors duration-150 ease-out hover:border-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <ImagePlus className="size-6" aria-hidden="true" />
          <span className="text-sm font-medium">Agregar imágenes</span>
          <span className="text-xs text-slate-400">PNG, JPG o WebP · máx 5 MB c/u</span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <AnimatePresence initial={false} mode="popLayout">
            {gallery.map((item, index) => (
              <motion.div
                key={item.key}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                className={cn(
                  'group relative aspect-square overflow-hidden rounded-xl bg-slate-50',
                  index === 0 ? 'ring-2 ring-primary ring-offset-2' : 'ring-1 ring-slate-200',
                )}
              >
                <img
                  src={item.url}
                  alt={`Imagen ${index + 1}`}
                  className="h-full w-full object-cover"
                />

                {index === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                    Portada
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="absolute right-2 top-2 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm transition-colors duration-150 ease-out hover:bg-white hover:text-rose-600"
                  aria-label={`Eliminar imagen ${index + 1}`}
                >
                  <X className="size-3.5" />
                </button>

                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1 opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm transition-colors duration-150 ease-out hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Mover a la izquierda"
                  >
                    <ArrowLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === gallery.length - 1}
                    className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm transition-colors duration-150 ease-out hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Mover a la derecha"
                  >
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}

            {canAddMore && (
              <motion.button
                key="add-slot"
                type="button"
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => inputRef.current?.click()}
                className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors duration-150 ease-out hover:border-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <ImagePlus className="size-5" aria-hidden="true" />
                <span className="text-xs font-medium">Agregar</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function ProductFormFields({
  form,
  errors,
  gallery,
  onGalleryChange,
  onUpdateField,
  onTipoChange,
  onColoreadoChange,
  isEdit = false,
}) {
  // RN-10: aerografía solo en M/G
  const tamanoOptions = [
    { value: null, label: 'Elige el tamaño' },
    ...Object.entries(FOAMI_SIZES)
      .filter(([key]) => form.coloreado !== 'A' || key === 'M' || key === 'G')
      .map(([value, label]) => ({ value, label })),
  ];

  const temporadaOptions = [
    { value: null, label: 'Selecciona una temporada' },
    ...FOAMI_TEMPORADAS.map((temporada) => ({ value: temporada, label: temporada })),
  ];

  if (form.temporada && !FOAMI_TEMPORADAS.includes(form.temporada)) {
    temporadaOptions.splice(1, 0, { value: form.temporada, label: form.temporada });
  }

  const personajeOptions = [
    { value: null, label: 'Selecciona un personaje' },
    ...FOAMI_PERSONAJES.map((personaje) => ({ value: personaje, label: personaje })),
  ];

  if (form.personaje && !FOAMI_PERSONAJES.includes(form.personaje)) {
    personajeOptions.splice(1, 0, { value: form.personaje, label: form.personaje });
  }

  return (
    <div className="flex flex-col gap-4">
      <Input
        label="Nombre"
        id="nombre"
        name="nombre"
        value={form.nombre_producto}
        onChange={(e) => onUpdateField('nombre_producto', e.target.value)}
        error={errors.nombre_producto}
        placeholder="Nombre del producto"
      />

      <div className="flex flex-col gap-1.5">
        {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
        <label htmlFor="descripcion" className="text-sm font-medium text-slate-700">
          Descripción <span className="font-normal text-slate-400">(opcional)</span>
        </label>
        <textarea
          id="descripcion"
          name="descripcion"
          value={form.descripcion}
          onChange={(e) => onUpdateField('descripcion', e.target.value)}
          placeholder="Descripción del producto"
          rows={3}
          className={`min-h-11 w-full cursor-text rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 ${
            errors.descripcion
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
              : 'border-slate-300 focus:border-slate-500 focus:ring-slate-500'
          }`}
        />
        {errors.descripcion && <p className="text-sm text-red-600">{errors.descripcion}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Precio"
          id="precio"
          name="precio"
          type="number"
          step="0.01"
          value={form.precio}
          onChange={(e) => onUpdateField('precio', e.target.value)}
          error={errors.precio}
          placeholder="0.00"
          startAdornment="$"
          endAdornment="MXN"
          className="tabular-nums"
        />

        <Input
          label="Stock"
          id="stock"
          name="stock"
          type="number"
          step="1"
          value={form.stock}
          onChange={(e) => onUpdateField('stock', e.target.value)}
          error={errors.stock}
          placeholder="0"
          className="tabular-nums"
        />
      </div>

      <ProductTypeSelector
        label="Tipo de producto"
        options={tipoOptions}
        value={form.tipo}
        onChange={onTipoChange}
        error={errors.tipo}
        disabled={isEdit}
      />

      <AnimatePresence mode="wait" initial={false}>
        {form.tipo === 'F' && (
          <motion.fieldset
            key="foami"
            {...collapseMotion}
            className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4"
          >
            <legend className="px-2 text-sm font-medium text-slate-700">Campos de Foami</legend>

            <Select
              label="Coloreado"
              id="coloreado"
              options={coloreadoOptions}
              value={form.coloreado}
              onChange={onColoreadoChange}
              error={errors.coloreado}
            />

            <Select
              label="Tamaño"
              id="tamano"
              options={tamanoOptions}
              value={form.tamano}
              onChange={(val) => onUpdateField('tamano', val)}
              error={errors.tamano}
            />

            <Select
              label="Temporada"
              id="temporada"
              options={temporadaOptions}
              value={form.temporada || null}
              onChange={(val) => onUpdateField('temporada', val || '')}
              error={errors.temporada}
              placeholder="Ej: Navidad, Día de muertos"
            />

            <Select
              label="Personaje"
              id="personaje"
              options={personajeOptions}
              value={form.personaje || null}
              onChange={(val) => onUpdateField('personaje', val || '')}
              error={errors.personaje}
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {checkboxFields.map(({ key, label }) => (
                // eslint-disable-next-line jsx-a11y/label-has-associated-control
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    className="cursor-pointer rounded"
                    checked={form[key]}
                    onChange={(e) => onUpdateField(key, e.target.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </motion.fieldset>
        )}

        {form.tipo === 'L' && (
          <motion.fieldset
            key="libro"
            {...collapseMotion}
            className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4"
          >
            <legend className="px-2 text-sm font-medium text-slate-700">Campos de Libro</legend>

            <Select
              label="Tipo de libro"
              id="tipoLibro"
              options={libroTipoOptions}
              value={form.tipo_libro}
              onChange={(val) => {
                onUpdateField('tipo_libro', val);
                if (val === 'L') onUpdateField('grado', null);
              }}
              error={errors.tipo_libro}
            />

            {form.tipo_libro !== 'L' && (
              <Select
                label="Grado"
                id="grado"
                options={gradoOptions}
                value={form.grado}
                onChange={(val) => onUpdateField('grado', val)}
                error={errors.grado}
              />
            )}

            <Input
              label="Editorial"
              id="editorial"
              name="editorial"
              value={form.editorial}
              onChange={(e) => onUpdateField('editorial', e.target.value)}
              error={errors.editorial}
              placeholder="Nombre de la editorial"
            />
          </motion.fieldset>
        )}

        {form.tipo === 'D' && (
          <motion.fieldset
            key="didactico"
            {...collapseMotion}
            className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4"
          >
            <legend className="px-2 text-sm font-medium text-slate-700">Campos de Didáctico</legend>

            <Input
              label="Tipo didáctico"
              id="tipoDidactico"
              name="tipoDidactico"
              value={form.tipo_didactico}
              onChange={(e) => onUpdateField('tipo_didactico', e.target.value)}
              error={errors.tipo_didactico}
              placeholder="Ej: Rompecabezas"
            />
          </motion.fieldset>
        )}

        {form.tipo === 'M' && (
          <motion.fieldset
            key="mandil"
            {...collapseMotion}
            className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4"
          >
            <legend className="px-2 text-sm font-medium text-slate-700">Campos de Mandil</legend>
            <Select
              label="Talla"
              id="talla"
              options={mandilSizeOptions}
              value={form.talla}
              onChange={(val) => onUpdateField('talla', val)}
              error={errors.talla}
            />
          </motion.fieldset>
        )}
      </AnimatePresence>

      <ImageGalleryField gallery={gallery} onChange={onGalleryChange} />
      {errors.gallery && <p className="text-sm text-red-500">{errors.gallery}</p>}
    </div>
  );
}

export default ProductFormFields;
