import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { passwordRequirements } from '../schemas/registerSchema';

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -4 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
  },
};

function PasswordRequirements({ value = '' }) {
  return (
    <motion.ul
      variants={listVariants}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-1.5"
    >
      {passwordRequirements.map((req) => {
        const met = req.test(value);
        return (
          <motion.li
            key={req.key}
            variants={itemVariants}
            className={cn(
              'flex items-center gap-2 text-xs transition-colors duration-200 ease-out',
              met ? 'text-emerald-600' : 'text-rose-500',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-4 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ease-out',
                met ? 'bg-emerald-100' : 'bg-rose-100',
              )}
            >
              {met ? <Check className="size-3" /> : <X className="size-3" />}
            </span>
            <span>{req.label}</span>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

export default PasswordRequirements;
