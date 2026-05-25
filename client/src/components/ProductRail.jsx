import { motion } from 'motion/react';
import ProductCard from './ProductCard';

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] },
  },
};

function ProductRail({ title, accentTitle, products, onViewAll, onAddToCart }) {
  if (products.length === 0) return null;

  return (
    <section className="content-container py-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-balance text-xl font-bold text-slate-900">
          {title} {accentTitle && <span className="text-primary">{accentTitle}</span>}
        </h2>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="cursor-pointer text-sm font-medium text-primary transition-colors duration-150 ease-out hover:text-primary-dark"
          >
            Ver todos →
          </button>
        )}
      </div>

      <motion.div
        variants={gridVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
      >
        {products.map((product) => (
          <motion.div key={product.id_producto} variants={cardVariants}>
            <ProductCard product={product} onAddToCart={onAddToCart} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

export default ProductRail;
