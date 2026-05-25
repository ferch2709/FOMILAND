const { z } = require('zod');

const createClienteSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(150),
  telefono: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
  email: z
    .string()
    .trim()
    .max(150)
    .email('Correo invalido')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  escuela: z
    .string()
    .trim()
    .max(150)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
  escuela_cct: z
    .string()
    .trim()
    .max(20)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
});

const updateClienteSchema = z.object({
  nombre: z.string().trim().min(1).max(150).optional(),
  telefono: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
  email: z
    .string()
    .trim()
    .max(150)
    .email('Correo invalido')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  escuela: z
    .string()
    .trim()
    .max(150)
    .nullable()
    .optional()
    .transform((val) => (val === '' ? null : val)),
  frecuente: z.boolean().optional(),
});

const changeClientePasswordSchema = z.object({
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

module.exports = { createClienteSchema, updateClienteSchema, changeClientePasswordSchema };
