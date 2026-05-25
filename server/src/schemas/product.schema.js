const { z } = require('zod');

const coerceNumber = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : Number(val)),
  z.number(),
);

const coerceInt = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : Number(val)),
  z.number().int(),
);

const coerceBool = z.preprocess((val) => val === 'true' || val === true, z.boolean());

const nullableText = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
  z.string().nullable().optional(),
);

const gradoPreprocess = (val) => {
  if (val === '' || val === undefined || val === null) return undefined;
  const n = Number(val);
  return Number.isNaN(n) ? val : n;
};

const gradoSchema = z.preprocess(
  gradoPreprocess,
  z
    .union([z.number().int().min(1).max(6), z.enum(['K1', 'K2', 'K3'])])
    .optional()
    .nullable(),
);

// RN-10: aerografia (coloreado=A) only allowed on sizes M/G
function applyRN10(data, ctx) {
  if (
    data.tipo === 'F' &&
    data.coloreado === 'A' &&
    data.tamano &&
    !['M', 'G'].includes(data.tamano)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['tamano'],
      message: 'Con aerografia (coloreado=A) solo se permiten tamanos M o G',
    });
  }
  if (data.tipo === 'L' && data.tipo_libro === 'A' && data.grado == null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['grado'],
      message: 'El grado es obligatorio para libros de apoyo',
    });
  }
}

const productoBase = {
  nombre_producto: z.string().min(1, 'El nombre es obligatorio'),
  descripcion: nullableText,
  precio: coerceNumber.pipe(z.number().nonnegative('El precio debe ser >= 0')),
  stock: coerceInt.pipe(z.number().int().nonnegative()).default(0),
  oculto: coerceBool.default(false),
};

const foamiFields = {
  tamano: z.enum(['CH', 'M', 'G', 'D']),
  coloreado: z.enum(['A', 'I']),
  temporada: nullableText,
  personaje: nullableText,
  didactico: coerceBool.default(false),
  termoformado: coerceBool.default(false),
  molde: coerceBool.default(false),
  pliegos: coerceBool.default(false),
  mural: coerceBool.default(false),
};

const createProductSchema = z
  .discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('F'), ...productoBase, ...foamiFields }),
    z.object({
      tipo: z.literal('L'),
      ...productoBase,
      grado: gradoSchema,
      tipo_libro: z.enum(['A', 'L']),
      editorial: nullableText,
    }),
    z.object({
      tipo: z.literal('D'),
      ...productoBase,
      tipo_didactico: z.string().min(1, 'El tipo de didactico es obligatorio'),
    }),
    z.object({
      tipo: z.literal('M'),
      ...productoBase,
      talla: z.enum(['CH', 'M', 'G', 'U'], { required_error: 'La talla es obligatoria' }),
    }),
  ])
  .superRefine(applyRN10);

module.exports = { createProductSchema };
