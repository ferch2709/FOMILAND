import { z } from 'zod';

const numPreprocess = (v) => {
  if (v === '' || v === undefined || v === null) return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? undefined : n;
};

const boolPreprocess = (v) => v === true || v === 'true';

const gradoPreprocess = (v) => {
  if (v === '' || v === undefined || v === null) return undefined;
  const n = Number(v);
  return Number.isNaN(n) ? v : n;
};

const baseFields = {
  nombre_producto: z
    .string({ required_error: 'El nombre es requerido' })
    .min(3, 'Mínimo 3 caracteres')
    .max(120, 'Máximo 120 caracteres'),
  descripcion: z.string().max(500, 'Máximo 500 caracteres').optional().default(''),
  precio: z.preprocess(
    numPreprocess,
    z
      .number({ required_error: 'El precio es requerido' })
      .min(0, 'El precio no puede ser negativo'),
  ),
  stock: z.preprocess(
    (v) => {
      if (v === '' || v === undefined || v === null) return 0;
      const n = Number(v);
      return Number.isNaN(n) ? undefined : n;
    },
    z.number().int('El stock debe ser entero').min(0, 'El stock no puede ser negativo'),
  ),
};

const foamiFields = {
  tamano: z.enum(['CH', 'M', 'G', 'D'], { required_error: 'El tamaño es requerido' }),
  coloreado: z.enum(['A', 'I'], { required_error: 'El tipo de coloreado es requerido' }),
  temporada: z.string().optional(),
  personaje: z.string().optional(),
  didactico: z.preprocess(boolPreprocess, z.boolean().default(false)),
  termoformado: z.preprocess(boolPreprocess, z.boolean().default(false)),
  molde: z.preprocess(boolPreprocess, z.boolean().default(false)),
  pliegos: z.preprocess(boolPreprocess, z.boolean().default(false)),
  mural: z.preprocess(boolPreprocess, z.boolean().default(false)),
};

const gradoSchema = z.preprocess(
  gradoPreprocess,
  z
    .union([z.number().int().min(1).max(6), z.enum(['K1', 'K2', 'K3'])])
    .optional()
    .nullable(),
);

export const productSchema = z
  .discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('F'), ...baseFields, ...foamiFields }),
    z.object({
      tipo: z.literal('L'),
      ...baseFields,
      grado: gradoSchema,
      tipo_libro: z.enum(['A', 'L'], { required_error: 'El tipo de libro es requerido' }),
      editorial: z.string().optional(),
    }),
    z.object({
      tipo: z.literal('D'),
      ...baseFields,
      tipo_didactico: z
        .string({ required_error: 'El tipo didáctico es requerido' })
        .min(1, 'El tipo didáctico es requerido'),
    }),
    z.object({
      tipo: z.literal('M'),
      ...baseFields,
      talla: z.enum(['CH', 'M', 'G', 'U'], { required_error: 'La talla es requerida' }),
    }),
  ])
  .superRefine((data, ctx) => {
    if (data.tipo === 'F' && data.coloreado === 'A' && !['M', 'G'].includes(data.tamano)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tamano'],
        message: 'Aerografía solo disponible en tamaños M y G',
      });
    }
    if (data.tipo === 'L' && data.tipo_libro === 'A' && data.grado == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['grado'],
        message: 'El grado es requerido para libros de apoyo',
      });
    }
  });
