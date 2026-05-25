import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { cn } from '../lib/cn';

const BANNERS = [
  {
    title: 'Figuras de foami',
    subtitle: 'Más de 500 modelos en almacén',
    badge: 'Foami',
    image: '/images/categories/figuras-foami.jpg',
  },
  {
    title: 'Libros de primaria',
    subtitle: 'Apoyo y lectura, de 1° a 6°',
    badge: 'Libros',
    image: '/images/categories/libros-primaria.jpg',
  },
  {
    title: 'Material didáctico',
    subtitle: 'Juegos y herramientas para el aula',
    badge: 'Didáctico',
    image: '/images/categories/material-didactico.jpg',
  },
  {
    title: 'Mandiles escolares',
    subtitle: 'Para uniforme y actividades',
    badge: 'Mandiles',
    image: '/images/categories/mandiles-escolares.jpg',
  },
  {
    title: 'Foami con aerografía',
    subtitle: 'Pintado a mano, en mediano y grande',
    badge: 'Foami',
    image: '/images/categories/foami-aerografia.jpg',
  },
  {
    title: 'Regreso a clases',
    subtitle: 'Foami y libros para el inicio del ciclo',
    badge: 'Temporada',
    image: '/images/categories/regreso-clases.jpg',
  },
  {
    title: 'Personajes y temporadas',
    subtitle: 'Princesas, superhéroes, navidad, día de muertos y más',
    badge: 'Foami',
    image: '/images/categories/personajes-temporadas.webp',
  },
  {
    title: 'Pedidos al mayoreo',
    subtitle: 'Precio especial por volumen',
    badge: 'Mayoreo',
    image: '/images/categories/mayoreo.avif',
  },
  {
    title: 'Material por grado escolar',
    subtitle: 'Encuentra lo de cada año en un solo lugar',
    badge: 'Escuelas',
    image: '/images/categories/material-grado.webp',
  },
];

function PromoBanners() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'start', slidesToScroll: 1 }, [
    Autoplay({ delay: 3500, stopOnInteraction: false, stopOnMouseEnter: true }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState([]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    onSelect();
  }, [emblaApi, onSelect]);

  return (
    <section className="content-container py-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Explora por categoría</h2>
      </div>

      <div ref={emblaRef} className="overflow-hidden">
        <div className="-ml-6 flex lg:-ml-8">
          {BANNERS.map((banner) => (
            <div
              key={banner.title}
              className="min-w-0 flex-[0_0_100%] pl-6 sm:flex-[0_0_50%] lg:flex-[0_0_33.333%] lg:pl-8"
            >
              <div className="relative h-full overflow-hidden rounded-2xl bg-slate-900 px-8 py-10">
                <img
                  src={banner.image}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/55 to-slate-900/20"
                />
                <div className="relative">
                  <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                    {banner.badge}
                  </span>
                  <h3 className="mt-4 text-xl font-bold text-white drop-shadow-sm">
                    {banner.title}
                  </h3>
                  <p className="mt-1 text-pretty text-sm text-white/85">{banner.subtitle}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex justify-center gap-2">
        {scrollSnaps.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => emblaApi?.scrollTo(i)}
            className={cn(
              'size-2 cursor-pointer rounded-full transition-colors duration-150',
              selectedIndex === i ? 'bg-primary' : 'bg-slate-300',
            )}
            aria-label={`Banner ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

export default PromoBanners;
