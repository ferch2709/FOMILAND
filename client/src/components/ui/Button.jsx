import { cn } from '../../lib/cn';

function Button({ type = 'button', loading, children, className, disabled, ...props }) {
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      disabled={disabled || loading}
      className={cn(
        'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 text-sm font-medium text-white',
        'transition-[background-color,box-shadow,opacity] duration-150 ease-out',
        'hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/30 focus:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {loading && (
        <div
          className="size-4 rounded-full border-2 border-white/30 border-t-white"
          style={{ animation: 'spin 600ms linear infinite' }}
        />
      )}
      <span
        className={cn(
          'inline-flex items-center gap-2 transition-opacity duration-150 ease-out',
          loading && 'opacity-70',
        )}
      >
        {children}
      </span>
    </button>
  );
}

export default Button;
