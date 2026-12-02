import { AnimatePresence, motion } from 'motion/react';
import { useLenis } from '../context/useLenis';
import { ArrowUpIcon } from './Icons';

export function ScrollProgressPill() {
  const { isScrolled, scrollTo } = useLenis();

  return (
    <AnimatePresence>
      {isScrolled && (
        <motion.button
          type="button"
          className="scroll-progress-pill lg-glass no-print"
          initial={{ opacity: 0, y: 18, scale: 0.9, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: 14, scale: 0.9, filter: 'blur(6px)' }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => scrollTo(0)}
          aria-label="Kembali ke atas halaman"
        >
          <span className="scroll-progress-ring" aria-hidden="true">
            <span className="scroll-progress-ring-inner">
              <ArrowUpIcon size={11} />
            </span>
          </span>
          <span>Ke Atas</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
