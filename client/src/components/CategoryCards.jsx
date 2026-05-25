import { BookOpen, Brush, Gamepad2, ShirtIcon } from 'lucide-react';

const CATEGORIES = [
  { key: 'F', label: 'Foami', icon: Brush, bg: 'bg-primary-light', color: 'text-primary' },
  { key: 'L', label: 'Libros', icon: BookOpen, bg: 'bg-amber-50', color: 'text-amber-600' },
  { key: 'D', label: 'Didácticos', icon: Gamepad2, bg: 'bg-emerald-50', color: 'text-emerald-600' },
  { key: 'M', label: 'Mandiles', icon: ShirtIcon, bg: 'bg-rose-50', color: 'text-rose-600' },
];

function CategoryCards({ onCategoryChange }) {
  return (
    <section className="content-container py-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Compra por categoría</h2>
      </div>

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onCategoryChange(cat.key)}
              className="group flex cursor-pointer flex-col items-center gap-3"
            >
              <div
                className={`flex size-28 items-center justify-center rounded-full border border-slate-100 transition-shadow duration-150 group-hover:shadow-md ${cat.bg}`}
              >
                <Icon className={`size-10 ${cat.color}`} />
              </div>
              <span className="text-sm font-semibold text-slate-800">{cat.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default CategoryCards;
