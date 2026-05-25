import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/cn';
import WhatsAppButton from './WhatsAppButton';

const SLIDES = [
  {
    eyebrow: 'Mayoreo y menudeo',
    title: 'Gran variedad de foami',
    subtitle: 'Catálogo muy amplio en la zona conurbada de Veracruz',
    cta: 'Ver productos',
    bg: 'bg-slate-900',
    image: '/images/hero-surtida.jpg',
  },
  {
    eyebrow: 'Foami',
    title: 'Figuras de foami para cada fecha del calendario escolar',
    subtitle:
      'Personajes, letras y números cortados y listos para mostrador. Tamaños desde dulcero hasta grande.',
    cta: 'Ver productos',
    bg: 'bg-primary-darker',
    image: '/images/hero-foami.jpg',
  },
  {
    eyebrow: 'Libros variados',
    title: 'Material de apoyo y lectura',
    subtitle: 'Libros por grado escolar, listos para entregar.',
    cta: 'Ver productos',
    bg: 'bg-emerald-900',
    image: '/images/hero-lectura.jpg',
  },
];

function HeroCarousel({ onNavigate }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 5000, stopOnInteraction: false, stopOnMouseEnter: true }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
  }, [emblaApi, onSelect]);

  const resetAutoplay = useCallback(() => {
    emblaApi?.plugins().autoplay?.reset();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index) => {
      if (!emblaApi) return;
      emblaApi.scrollTo(index);
      resetAutoplay();
    },
    [emblaApi, resetAutoplay],
  );

  const scrollPrev = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollPrev();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollNext = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollNext();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  return (
    <div className="content-container py-6">
      <div className="relative">
        <div ref={emblaRef} className="overflow-hidden rounded-2xl">
          <div className="flex">
            {SLIDES.map((slide) => (
              <div
                key={slide.title}
                className={cn(
                  'relative flex min-w-0 flex-[0_0_100%] flex-col justify-center overflow-hidden px-8 py-16 pb-20 lg:px-16 lg:py-24 lg:pb-28',
                  slide.bg,
                )}
              >
                {slide.image && (
                  <>
                    <img
                      src={slide.image}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 size-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/55 to-slate-900/15"
                    />
                  </>
                )}
                <div className="relative">
                  <p className="text-sm font-medium text-white/70">{slide.eyebrow}</p>
                  <h2 className="mt-2 max-w-lg text-balance text-3xl font-extrabold text-white lg:text-5xl">
                    {slide.title}
                  </h2>
                  <p className="mt-3 max-w-md text-pretty text-sm text-white/80 lg:text-base">
                    {slide.subtitle}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate?.('/productos')}
                      className="cursor-pointer rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-slate-900 transition-colors duration-150 hover:bg-white/90"
                    >
                      {slide.cta} →
                    </button>
                    <WhatsAppButton variant="icon-text" size="sm" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Dots inside hero, bottom center */}
          <div className="absolute inset-x-0 bottom-6 flex justify-center gap-2">
            {SLIDES.map((slide, i) => (
              <button
                key={slide.title}
                type="button"
                onClick={() => scrollTo(i)}
                className={cn(
                  'h-2 cursor-pointer rounded-full transition-[width,background-color] duration-200 ease-out',
                  selectedIndex === i ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/60',
                )}
                aria-label={`Ir a slide ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={scrollPrev}
          aria-label="Slide anterior"
          className="absolute -left-9 top-1/2 z-20 -mt-9 hidden size-[72px] cursor-pointer items-center justify-center rounded-full bg-slate-50 text-slate-900 transition-transform duration-150 ease-out hover:scale-105 lg:flex"
        >
          <ChevronLeft className="size-6" />
        </button>

        <button
          type="button"
          onClick={scrollNext}
          aria-label="Slide siguiente"
          className="absolute -right-9 top-1/2 z-20 -mt-9 hidden size-[72px] cursor-pointer items-center justify-center rounded-full bg-slate-50 text-slate-900 transition-transform duration-150 ease-out hover:scale-105 lg:flex"
        >
          <ChevronRight className="size-6" />
        </button>
      </div>
    </div>
  );
}

export default HeroCarousel;
