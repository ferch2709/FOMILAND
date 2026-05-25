import { z } from 'zod';

export const passwordRequirements = [
  { key: 'length', label: 'Al menos 8 caracteres', test: (v) => v.length >= 8 },
  { key: 'letter', label: 'Incluye una letra', test: (v) => /[a-zA-Z]/.test(v) },
  { key: 'number', label: 'Incluye un número', test: (v) => /\d/.test(v) },
];

export const registerSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Mínimo 2 caracteres'),
    telefono: z.string().regex(/^\d{10}$/, 'Ingresa 10 dígitos sin espacios'),
    email: z.string().trim().min(1, 'El correo es requerido').email('Correo inválido'),
    escuela: z.string().trim().optional(),
    escuela_cct: z
      .string()
      .regex(/^[0-9A-Z]{10}$/, 'CCT inválido')
      .nullable()
      .optional(),
    password: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[a-zA-Z]/, 'Debe incluir al menos una letra')
      .regex(/\d/, 'Debe incluir al menos un número'),
    confirmPassword: z.string().min(1, 'Confirma la contraseña'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  })
  .transform((data) => ({
    nombre: data.nombre,
    telefono: `+52${data.telefono}`,
    email: data.email,
    escuela: data.escuela || '',
    escuela_cct: data.escuela_cct || null,
    password: data.password,
  }));
