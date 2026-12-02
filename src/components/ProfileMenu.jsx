import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDownIcon, LogOutIcon, UserIcon } from './Icons';
import './ProfileMenu.css';

export function ProfileMenu({ user, onLogout, onSwitchDemoRole }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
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

  const roleText =
    user.role === 'kepala_desa'
      ? 'Kepala Desa'
      : user.role === 'petugas'
        ? 'Petugas Desa'
        : `${user.name} · Warga`;

  return (
    <div className="profile-menu-wrap" ref={wrapperRef}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        className="profile-pill-btn lg-glass"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="profile-avatar">{user.initials || 'FD'}</span>
        <span className="profile-label">{roleText}</span>
        <ChevronDownIcon size={15} color="#6B7757" />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, scale: 0.96, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="profile-dropdown lg-glass-strong"
            role="menu"
          >
            <div className="profile-dropdown-head">
              <div className="profile-dropdown-name">{user.name}</div>
              <div className="profile-dropdown-meta">
                {user.roleLabel} · {user.email}
              </div>
            </div>

            {user.isDemo && onSwitchDemoRole && (
              <div className="profile-dropdown-section">
                <div className="profile-dropdown-caption">Ganti Peran Demo</div>
                {['warga', 'petugas', 'kepala_desa']
                  .filter((r) => r !== user.role)
                  .map((roleKey) => (
                    <button
                      key={roleKey}
                      type="button"
                      role="menuitem"
                      className="profile-dropdown-item"
                      onClick={() => {
                        setOpen(false);
                        onSwitchDemoRole(roleKey);
                      }}
                    >
                      <UserIcon size={15} />
                      <span>
                        Masuk sebagai{' '}
                        {roleKey === 'warga'
                          ? 'Warga'
                          : roleKey === 'petugas'
                            ? 'Petugas Desa'
                            : 'Kepala Desa'}
                      </span>
                    </button>
                  ))}
              </div>
            )}

            <div className="profile-dropdown-footer">
              <button
                type="button"
                role="menuitem"
                className="profile-dropdown-item profile-dropdown-item--danger"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
              >
                <LogOutIcon size={15} />
                <span>Keluar ke Halaman Login</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
