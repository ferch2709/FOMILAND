// Formatea un numero telefonico mexicano para display.
// Acepta cualquier entrada con o sin lada, con o sin signos.
//
// Ejemplos:
//   "+522297000525" -> "+52 229 700 0525"
//   "522297000525"  -> "+52 229 700 0525"
//   "2297000525"    -> "229 700 0525"
//   "229700"        -> "229 700"
export function formatMxPhone(value) {
  if (!value) return '';
  const digits = String(value).replace(/\D/g, '');

  // Numero con lada MX (52) + 10 digitos = 12 caracteres
  if (digits.length === 12 && digits.startsWith('52')) {
    const local = digits.slice(2);
    return `+52 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }

  // 10 digitos (sin lada) — asumimos MX local
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }

  // Partial: hasta 10 digitos
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  if (digits.length <= 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }

  // Fallback: devolver el valor original sin cambio
  return String(value);
}
