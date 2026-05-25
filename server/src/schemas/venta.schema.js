const { z } = require('zod');

const createVentaSchema = z
  .object({
    id_cliente: z.number().int().positive('El cliente es obligatorio'),
    tipo_pago: z.enum(['C', 'A']),
    productos: z
      .array(
        z.object({
          id_producto: z.number().int().positive(),
          cantidad: z.number().int().positive('La cantidad debe ser mayor a 0'),
        }),
      )
      .min(1, 'Debe incluir al menos un producto'),
    monto_abono_inicial: z.number().positive().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.tipo_pago === 'A' &&
      (data.monto_abono_inicial === null || data.monto_abono_inicial === undefined)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['monto_abono_inicial'],
        message: 'El abono inicial es obligatorio para ventas a credito',
      });
    }
  });

const createAbonoSchema = z.object({
  monto_abonado: z.number().positive('El monto debe ser mayor a 0'),
});

module.exports = { createVentaSchema, createAbonoSchema };
