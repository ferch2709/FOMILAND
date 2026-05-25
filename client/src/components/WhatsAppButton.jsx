function WhatsAppLogo({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

const SIZE_STYLES = {
  sm: {
    pill: 'h-10 px-4 text-sm gap-2',
    icon: 'size-4',
    fab: 'size-12',
    fabIcon: 'size-5',
  },
  md: {
    pill: 'h-12 px-6 text-base gap-2.5',
    icon: 'size-5',
    fab: 'size-14',
    fabIcon: 'size-6',
  },
  lg: {
    pill: 'h-14 px-7 text-lg gap-3',
    icon: 'size-6',
    fab: 'size-16',
    fabIcon: 'size-7',
  },
};

function WhatsAppButton({
  variant = 'icon-text',
  size = 'md',
  label = 'Escríbenos',
  message,
  className = '',
  fixed = false,
}) {
  const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER;

  if (!whatsappNumber) return null;

  const styles = SIZE_STYLES[size] ?? SIZE_STYLES.md;
  const href = message
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${whatsappNumber}`;

  const baseClasses =
    'inline-flex items-center justify-center font-semibold text-white bg-[#25D366] cursor-pointer transition-colors duration-150 hover:bg-[#1FB855] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2';

  const fixedClasses = fixed ? 'fixed bottom-6 right-6 z-40 shadow-lg' : '';

  if (variant === 'icon') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className={`${baseClasses} ${styles.fab} rounded-full ${fixedClasses} ${className}`}
        style={fixed ? { paddingBottom: 'env(safe-area-inset-bottom)' } : undefined}
      >
        <WhatsAppLogo className={styles.fabIcon} />
      </a>
    );
  }

  if (variant === 'text') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${baseClasses} ${styles.pill} rounded-full ${fixedClasses} ${className}`}
      >
        {label}
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${baseClasses} ${styles.pill} rounded-full ${fixedClasses} ${className}`}
    >
      <WhatsAppLogo className={styles.icon} />
      {label}
    </a>
  );
}

export default WhatsAppButton;
export { WhatsAppLogo };
