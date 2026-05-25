import { cn } from '../../lib/cn';

function Skeleton({ className }) {
  return (
    <div className={cn('relative overflow-hidden rounded-md bg-slate-100', className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
  );
}

export default Skeleton;
