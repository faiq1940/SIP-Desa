import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  HomeIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../components/Icons';
import {
  GsapScrollSequence,
  GsapSplitText,
} from '../components/ScrollRevealPrimitives';
import { DEMO_ACCOUNTS } from '../data/seedData';
import {
  loginDemoRole,
  loginWithCredentials,
  registerCitizen,
} from '../services/authService';
import './LoginPage.css';

const ROLE_ICON = {
  warga: UserIcon,
  petugas: FileTextIcon,
  kepala_desa: ShieldCheckIcon,
};

const ROLE_SHORT_LABEL = {
  warga: 'Warga',
  petugas: 'Petugas',
  kepala_desa: 'Kepala Desa',
};

export function LoginPage({ onAuthenticated }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [regNik, setRegNik] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regAlamat, setRegAlamat] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cardRef = useRef(null);

  useLayoutEffect(() => {
    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (prefersReduced || !cardRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, {
        y: 18,
        opacity: 0,
        duration: 0.55,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, cardRef);

    return () => ctx.revert();
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await loginWithCredentials({
        identifier,
        password,
        remember,
      });
      onAuthenticated(user);
    } catch (err) {
      setError(err?.message || 'NIK / Email atau kata sandi salah.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (roleKey) => {
    setError('');
    setLoading(true);
    try {
      const user = await loginDemoRole(roleKey);
      onAuthenticated(user);
    } catch (err) {
      setError(err?.message || 'Gagal masuk mode demo.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await registerCitizen({
        nik: regNik,
        name: regName,
        email: regEmail,
        alamat: regAlamat,
        password: regPassword,
        passwordConfirmation: regConfirm,
      });
      onAuthenticated(user);
    } catch (err) {
      setError(err?.message || 'Pendaftaran akun gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell" ref={cardRef}>
        {/* Left Hero Card */}
        <aside className="login-hero-card lg-glass-dark">
          <div className="login-hero-top">
            <div className="login-brand">
              <div className="login-emblem">
                <HomeIcon size={20} color="#EBEBD8" />
              </div>
              <div>
                <div className="login-brand-name">SIP-Desa</div>
                <div className="login-brand-sub">Desa Sukamaju</div>
              </div>
            </div>

            <GsapSplitText
              as="h1"
              className="login-hero-title"
              text="Pelayanan Surat Desa Online"
              triggerOnScroll={false}
              delay={0.06}
              stagger={0.05}
            />
            <p className="login-hero-desc">
              Ajukan surat keterangan, lacak status, dan terima dokumen
              bersahkan E-Sign — semua dari satu portal.
            </p>
          </div>

          <div className="login-hero-features">
            {[
              { icon: UserIcon, text: 'Pengajuan mandiri 24 jam' },
              { icon: FileTextIcon, text: 'Verifikasi berkas transparan' },
              { icon: ShieldCheckIcon, text: 'Tanda tangan digital resmi' },
            ].map((feat) => (
              <div key={feat.text} className="login-hero-feat">
                <feat.icon size={15} />
                <span>{feat.text}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Right Form Card */}
        <main className="login-form-card lg-glass-strong">
          <div className="login-mode-tabs" role="tablist" aria-label="Mode Autentikasi">
            {[
              { id: 'login', label: 'Masuk' },
              { id: 'register', label: 'Daftar' },
            ].map((tab) => {
              const active = authMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`login-mode-tab ${active ? 'login-mode-tab--active' : ''}`}
                  onClick={() => {
                    setAuthMode(tab.id);
                    setError('');
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="login-mode-pill"
                      className="login-mode-tab-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    />
                  )}
                  <span className="login-mode-tab-label">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {authMode === 'login' ? (
              <motion.div
                key="login-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <GsapSplitText
                  as="h2"
                  className="login-heading"
                  text="Masuk ke Portal"
                  triggerOnScroll={false}
                  delay={0.04}
                  stagger={0.05}
                />

                <GsapScrollSequence
                  triggerKey="login"
                  stagger={0.06}
                  delay={0.12}
                  y={12}
                  start="top 98%"
                >
                  <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.98 }}
                          className="auth-error-box"
                          role="alert"
                        >
                          {error}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="auth-field" data-gsap-reveal>
                      <label className="auth-label" htmlFor="login-identifier">
                        NIK atau Email
                      </label>
                      <input
                        id="login-identifier"
                        type="text"
                        className="auth-input"
                        placeholder="Masukkan NIK atau email"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        autoComplete="username"
                      />
                    </div>

                    <div className="auth-field" data-gsap-reveal>
                      <label className="auth-label" htmlFor="login-password">
                        Kata Sandi
                      </label>
                      <div className="auth-input-wrap">
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          className="auth-input auth-input--with-icon"
                          placeholder="Masukkan kata sandi"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          className="auth-eye-btn"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                        >
                          {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                        </button>
                      </div>
                    </div>

                    <label className="auth-checkbox-label" data-gsap-reveal>
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                      />
                      <span>Ingat sesi</span>
                    </label>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.985 }}
                      className="btn btn-primary btn-lg btn-block"
                      disabled={loading}
                      data-gsap-reveal
                    >
                      <span>{loading ? 'Memverifikasi...' : 'Masuk'}</span>
                      {!loading && <ArrowRightIcon size={16} />}
                    </motion.button>
                  </form>

                  <div className="demo-divider" data-gsap-reveal>
                    Demo cepat
                  </div>

                  <div className="demo-pill-row" data-gsap-reveal>
                    {DEMO_ACCOUNTS.map((acc) => {
                      const IconComp = ROLE_ICON[acc.role] || UserIcon;
                      return (
                        <motion.button
                          key={acc.role}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          className="demo-pill-btn lg-glass"
                          onClick={() => handleQuickDemo(acc.role)}
                          disabled={loading}
                        >
                          <IconComp size={14} />
                          <span>{ROLE_SHORT_LABEL[acc.role] || acc.roleLabel}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </GsapScrollSequence>
              </motion.div>
            ) : (
              <motion.div
                key="register-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <GsapSplitText
                  as="h2"
                  className="login-heading"
                  text="Daftar Akun Warga"
                  triggerOnScroll={false}
                  delay={0.04}
                  stagger={0.05}
                />

                <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.98 }}
                        className="auth-error-box"
                        role="alert"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="register-two-col">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reg-nik">
                        NIK (16 Digit)
                      </label>
                      <input
                        id="reg-nik"
                        type="text"
                        inputMode="numeric"
                        maxLength={16}
                        className="auth-input"
                        placeholder="337401..."
                        value={regNik}
                        onChange={(e) => setRegNik(e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reg-name">
                        Nama Lengkap
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        className="auth-input"
                        placeholder="Sesuai KTP"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="auth-field">
                    <label className="auth-label" htmlFor="reg-email">
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      className="auth-input"
                      placeholder="nama@email.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-label" htmlFor="reg-alamat">
                      Alamat
                    </label>
                    <input
                      id="reg-alamat"
                      type="text"
                      className="auth-input"
                      placeholder="RT / RW, Dusun, Desa Sukamaju"
                      value={regAlamat}
                      onChange={(e) => setRegAlamat(e.target.value)}
                    />
                  </div>

                  <div className="register-two-col">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reg-pass">
                        Kata Sandi
                      </label>
                      <input
                        id="reg-pass"
                        type="password"
                        className="auth-input"
                        placeholder="Min. 6 karakter"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                      />
                    </div>
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reg-confirm">
                        Ulangi Sandi
                      </label>
                      <input
                        id="reg-confirm"
                        type="password"
                        className="auth-input"
                        placeholder="Ulangi sandi"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                      />
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.985 }}
                    className="btn btn-primary btn-lg btn-block"
                    disabled={loading}
                  >
                    {loading ? 'Mendaftarkan...' : 'Daftar & Masuk'}
                  </motion.button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
