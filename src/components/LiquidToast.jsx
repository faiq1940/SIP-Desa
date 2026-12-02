import { AnimatePresence, motion } from 'motion/react';
import { AlertIcon, BellIcon, CheckIcon, CloseIcon } from './Icons';
import './LiquidToast.css';

function ToneIcon({ tone }) {
  if (tone === 'success') return <CheckIcon size={16} />;
  if (tone === 'warning' || tone === 'error') return <AlertIcon size={16} />;
  return <BellIcon size={15} />;
}

function getToneLabel(tone, customTitle) {
  if (customTitle) return customTitle;
  switch (tone) {
    case 'success':
      return 'Berhasil';
    case 'warning':
      return 'Perhatian';
    case 'error':
      return 'Gagal';
    default:
      return 'Notifikasi Sistem';
  }
}

export function LiquidToastContainer({ toasts, onDismiss }) {
  return (
    <div
      className="liquid-toast-stack no-print"
      aria-live="polite"
      aria-label="Notifikasi"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {toasts.map((toast) => {
          const tone = toast.tone || 'info';
          const durationSec = (toast.duration || 3600) / 1000;
          return (
            <motion.div
              key={toast.id}
              layout
              role="status"
              initial={{ opacity: 0, y: 20, scale: 0.94, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 12, scale: 0.94, filter: 'blur(6px)' }}
              transition={{
                type: 'spring',
                stiffness: 420,
                damping: 30,
                mass: 0.85,
              }}
              className={`liquid-toast-card lg-glass lg-glass-strong liquid-toast-card--${tone}`}
            >
              <div className={`liquid-toast-orb liquid-toast-orb--${tone}`}>
                <ToneIcon tone={tone} />
              </div>

              <div className="liquid-toast-body">
                <div className="liquid-toast-title">
                  {getToneLabel(tone, toast.title)}
                </div>
                <div className="liquid-toast-msg">{toast.message}</div>
              </div>

              <button
                type="button"
                className="liquid-toast-close"
                onClick={() => onDismiss(toast.id)}
                aria-label="Tutup notifikasi"
              >
                <CloseIcon size={13} />
              </button>

              <motion.span
                className={`liquid-toast-progress liquid-toast-progress--${tone}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationSec, ease: 'linear' }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
