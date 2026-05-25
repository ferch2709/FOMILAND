import { z } from 'zod';

export const ventaSchema = z
  .object({
    id_cliente: z.number().int().positive('Selecciona un cliente'),
    tipo_pago: z.enum(['C', 'A'], { required_error: 'Selecciona el tipo de pago' }),
    productos: z
      .array(
        z.object({
          id_producto: z.number().int().positive(),
          nombre_producto: z.string(),
          precio: z.number(),
          stock: z.number(),
          cantidad: z.number().int().positive('La cantidad debe ser mayor a 0'),
        }),
      )
      .min(1, 'Agrega al menos un producto'),
    monto_abono_inicial: z.number().positive().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipo_pago === 'A') {
      if (!data.monto_abono_inicial || data.monto_abono_inicial <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['monto_abono_inicial'],
          message: 'El abono inicial es obligatorio para ventas a credito',
        });
      } else {
        const total = data.productos.reduce((sum, p) => sum + p.precio * p.cantidad, 0);
        const minAbono = Math.ceil(total * 0.5 * 100) / 100;
        if (total > 0 && data.monto_abono_inicial < minAbono) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['monto_abono_inicial'],
            message: `El abono inicial debe ser al menos 50% del total ($${minAbono.toFixed(2)})`,
          });
        }
      }
    }
    data.productos.forEach((p, i) => {
      if (p.cantidad > p.stock) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['productos', i, 'cantidad'],
          message: `Stock insuficiente (disponible: ${p.stock})`,
        });
      }
    });
  });
