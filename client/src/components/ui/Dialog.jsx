import { Dialog as BaseDialog } from '@base-ui-components/react/dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

function Dialog({ open, onOpenChange, children }) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </BaseDialog.Root>
  );
}

function DialogTrigger({ children, ...props }) {
  return <BaseDialog.Trigger {...props}>{children}</BaseDialog.Trigger>;
}

function DialogContent({ children, className, showCloseButton = true, ...props }) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        className={cn(
          'fixed inset-0 z-50 bg-black/50 backdrop-blur-sm',
          'transition-opacity duration-150 ease-out',
          'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
        )}
      />
      <BaseDialog.Popup
        className={cn(
          'no-scrollbar fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto',
          'rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl',
          'focus:outline-none',
          'transition-[transform,opacity] duration-300 ease-out',
          'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
          'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg',
          'sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-6',
          'sm:duration-200',
          'sm:data-[starting-style]:translate-y-[-50%] sm:data-[starting-style]:scale-95 sm:data-[starting-style]:opacity-0',
          'sm:data-[ending-style]:translate-y-[-50%] sm:data-[ending-style]:scale-95 sm:data-[ending-style]:opacity-0',
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <BaseDialog.Close
            className="absolute right-4 top-4 flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </BaseDialog.Close>
        )}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

function DialogTitle({ children, className, ...props }) {
  return (
    <BaseDialog.Title
      className={cn('text-balance text-xl font-bold text-slate-900', className)}
      {...props}
    >
      {children}
    </BaseDialog.Title>
  );
}

function DialogDescription({ children, className, ...props }) {
  return (
    <BaseDialog.Description
      className={cn('mt-1 text-pretty text-sm text-slate-500', className)}
      {...props}
    >
      {children}
    </BaseDialog.Description>
  );
}

function DialogClose({ children, ...props }) {
  return <BaseDialog.Close {...props}>{children}</BaseDialog.Close>;
}

export { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose };
