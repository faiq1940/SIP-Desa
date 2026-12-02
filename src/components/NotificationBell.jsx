import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellIcon } from './Icons';
import './NotificationBell.css';

export function NotificationBell({
  role,
  user,
  submissions = [],
  sessionLogs = [],
  onSelectItem,
  align = 'right',
  darkTrigger = false,
}) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => new Set());
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const items = useMemo(() => {
    const derived = [];

    if (role === 'warga') {
      const mine = submissions.filter(
        (s) => s.userId === user?.id || s.applicantName === user?.name,
      );
      mine.forEach((s) => {
        if (s.status === 'Perlu Perbaikan') {
          derived.push({
            id: `rev-${s.id}`,
            submissionId: s.id,
            tone: 'warning',
            title: `Perlu Perbaikan · ${s.serviceShort}`,
            desc: s.note || 'Ada berkas yang perlu diperbaiki.',
            meta: `${s.id} · Ketuk untuk perbaiki`,
          });
        } else if (s.status === 'Selesai') {
          derived.push({
            id: `done-${s.id}`,
            submissionId: s.id,
            tone: 'success',
            title: `Surat Disahkan · ${s.serviceShort}`,
            desc: 'Sudah ditandatangani E-Sign dan siap diunduh.',
            meta: `${s.id} · ${s.dateLabel}`,
          });
        } else if (s.status === 'Terverifikasi') {
          derived.push({
            id: `ver-${s.id}`,
            submissionId: s.id,
            tone: 'info',
            title: `Terverifikasi Petugas · ${s.serviceShort}`,
            desc: 'Menunggu pengesahan digital Kepala Desa.',
            meta: `${s.id} · ${s.dateLabel}`,
          });
        }
      });
    } else if (role === 'petugas') {
      submissions
        .filter((s) => s.status === 'Diajukan' || s.status === 'Perlu Perbaikan')
        .slice(0, 6)
        .forEach((s) => {
          derived.push({
            id: `q-${s.id}-${s.status}`,
            submissionId: s.id,
            tone: s.status === 'Perlu Perbaikan' ? 'warning' : 'info',
            title:
              s.status === 'Perlu Perbaikan'
                ? `Menunggu Revisi Warga · ${s.id}`
                : `Antrean Baru · ${s.id}`,
            desc: `${s.applicantName} mengajukan ${s.serviceShort}`,
            meta: s.shortDate,
          });
        });
    } else if (role === 'kepala_desa') {
      submissions
        .filter((s) => s.status === 'Terverifikasi')
        .forEach((s) => {
          derived.push({
            id: `sign-${s.id}`,
            submissionId: s.id,
            tone: 'warning',
            title: `Menunggu E-Sign · ${s.id}`,
            desc: `${s.serviceName} a.n. ${s.applicantName}`,
            meta: s.dateLabel,
          });
        });
    }

    const recent = sessionLogs.slice(0, 4).map((log) => ({
      id: `log-${log.id}`,
      submissionId: log.submissionId || null,
      tone: log.tone || 'success',
      title: log.title || 'Aktivitas Terbaru',
      desc: log.message,
      meta: log.timeLabel || 'Baru saja',
    }));

    return [...recent, ...derived];
  }, [role, user, submissions, sessionLogs]);

  const unreadCount = items.filter((item) => !readIds.has(item.id)).length;

  const markAllRead = () => {
    setReadIds(new Set(items.map((item) => item.id)));
  };

  return (
    <div className="notif-bell-wrap" ref={wrapRef}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        className={`notif-bell-btn ${darkTrigger ? 'lg-glass-dark notif-bell-btn--dark' : 'lg-glass'}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="Buka pusat notifikasi"
        aria-expanded={open}
      >
        <BellIcon size={17} />
        {unreadCount > 0 && (
          <span className="notif-bell-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, scale: 0.96, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className={`notif-popover lg-glass-strong ${align === 'left' ? 'notif-popover--left' : ''}`}
            role="dialog"
            aria-label="Pusat Notifikasi"
          >
            <div className="notif-popover-head">
              <div>
                <div className="notif-popover-title">Notifikasi Layanan</div>
                <div className="notif-popover-sub">
                  {unreadCount > 0
                    ? `${unreadCount} pemberitahuan belum dibaca`
                    : 'Semua notifikasi telah dibaca'}
                </div>
              </div>
              {items.length > 0 && unreadCount > 0 && (
                <button
                  type="button"
                  className="notif-clear-btn"
                  onClick={markAllRead}
                >
                  Tandai dibaca
                </button>
              )}
            </div>

            <div className="notif-popover-list" data-lenis-prevent>
              {items.length > 0 ? (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="notif-item-btn"
                    onClick={() => {
                      setReadIds((prev) => new Set([...prev, item.id]));
                      setOpen(false);
                      onSelectItem?.(item);
                    }}
                  >
                    <span
                      className={`notif-item-dot notif-item-dot--${item.tone || 'info'}`}
                    />
                    <div className="notif-item-content">
                      <div className="notif-item-title">{item.title}</div>
                      <div className="notif-item-desc">{item.desc}</div>
                      {item.meta && <div className="notif-item-time">{item.meta}</div>}
                    </div>
                  </button>
                ))
              ) : (
                <div className="notif-empty">Belum ada notifikasi layanan saat ini.</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
