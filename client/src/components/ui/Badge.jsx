import { cn } from '../../lib/cn';

const variants = {
  F: 'bg-primary-light text-primary-dark',
  L: 'bg-amber-50 text-amber-700',
  D: 'bg-green-50 text-green-700',
  M: 'bg-rose-50 text-rose-700',
  activo: 'bg-emerald-50 text-emerald-700',
  oculto: 'bg-red-50 text-red-600',
};

function Badge({ variant, children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
