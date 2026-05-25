import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { motion } from 'motion/react';
import HeroCarousel from '../components/HeroCarousel';
import CategoryCards from '../components/CategoryCards';
import ProductRail from '../components/ProductRail';
import PromoBanners from '../components/PromoBanners';
import Skeleton from '../components/ui/Skeleton';
import { publicApi } from '../lib/api';

const skeletonGridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const skeletonItemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] },
  },
};

const RAIL_SIZE = 5;

const PERSONAJE_COPY = {
  Superhéroes: { title: '¡Al rescate! Foami de', accentTitle: 'Superhéroes' },
  Princesas: { title: 'Magia en el aula,', accentTitle: 'Princesas' },
  Infantiles: { title: 'Clásicos que nunca fallan,', accentTitle: 'Infantiles' },
  Animales: { title: 'Del campo al salón,', accentTitle: 'Animales' },
  Profesiones: { title: 'Aprende con oficio,', accentTitle: 'Profesiones' },
  Novedades: { title: 'Recién llegados,', accentTitle: 'Novedades' },
};

const PERSONAJE_ORDER = [
  'Superhéroes',
  'Princesas',
  'Infantiles',
  'Animales',
  'Profesiones',
  'Novedades',
];

function sortByImage(products) {
  return products.slice().sort((a, b) => (b.imagen_url ? 1 : 0) - (a.imagen_url ? 1 : 0));
}

function CatalogHomePage() {
  const navigate = useNavigate();
  const { setActiveType, onAddToCart } = useOutletContext();
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchSections() {
      setLoading(true);
      try {
        const [foamiRes, librosRes, mandilesRes] = await Promise.all([
          publicApi.get('/catalogo?tipo=F&limit=100'),
          publicApi.get('/catalogo?tipo=L&limit=20'),
          publicApi.get('/catalogo?tipo=M&limit=20'),
        ]);

        if (cancelled) return;

        const allFoami = foamiRes.data || [];
        const libros = sortByImage(librosRes.data || []);
        const mandiles = sortByImage(mandilesRes.data || []);

        const built = [];

        // Rail general de Foami
        const foamiGeneral = sortByImage(allFoami);
        if (foamiGeneral.length > 0) {
          built.push({
            tipo: 'F',
            title: 'Lo que más sale en',
            accentTitle: 'Foami',
            products: foamiGeneral.slice(0, RAIL_SIZE),
            key: 'F-general',
          });
        }

        // Rails por personaje — solo si tienen al menos 2 productos
        const byPersonaje = {};
        allFoami.forEach((p) => {
          const g = p.subcategoria?.personaje;
          if (g) {
            if (!byPersonaje[g]) byPersonaje[g] = [];
            byPersonaje[g].push(p);
          }
        });

        PERSONAJE_ORDER.forEach((personaje) => {
          const group = byPersonaje[personaje];
          if (group && group.length >= 2) {
            built.push({
              tipo: 'F',
              ...PERSONAJE_COPY[personaje],
              products: sortByImage(group).slice(0, RAIL_SIZE),
              key: `F-${personaje}`,
            });
          }
        });

        // Categorías de apoyo
        if (libros.length >= 2) {
          built.push({
            tipo: 'L',
            title: 'Para reforzar en casa,',
            accentTitle: 'Libros',
            products: libros.slice(0, RAIL_SIZE),
            key: 'L',
          });
        }

        if (mandiles.length >= 2) {
          built.push({
            tipo: 'M',
            title: 'Para el taller,',
            accentTitle: 'Mandiles',
            products: mandiles.slice(0, RAIL_SIZE),
            key: 'M',
          });
        }

        if (!cancelled) setSections(built);
      } catch {
        if (!cancelled) setSections([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchSections();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCategorySelect = (type) => {
    setActiveType(type);
    navigate('/productos');
  };

  return (
    <div>
      <HeroCarousel onNavigate={navigate} />

      {loading ? (
        <div className="content-container py-8">
          <motion.div
            variants={skeletonGridVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
          >
            {Array.from({ length: 5 }, (_, i) => (
              <motion.div key={i} variants={skeletonItemVariants}>
                <Skeleton className="aspect-square rounded-xl" />
              </motion.div>
            ))}
          </motion.div>
        </div>
      ) : (
        sections.length > 0 && (
          <ProductRail
            title={sections[0].title}
            accentTitle={sections[0].accentTitle}
            products={sections[0].products}
            onViewAll={() => handleCategorySelect(sections[0].tipo)}
            onAddToCart={onAddToCart}
          />
        )
      )}

      <CategoryCards onCategoryChange={handleCategorySelect} />

      {!loading &&
        sections
          .slice(1)
          .map((section) => (
            <ProductRail
              key={section.key}
              title={section.title}
              accentTitle={section.accentTitle}
              products={section.products}
              onViewAll={() => handleCategorySelect(section.tipo)}
              onAddToCart={onAddToCart}
            />
          ))}

      <PromoBanners />
    </div>
  );
}

export default CatalogHomePage;
