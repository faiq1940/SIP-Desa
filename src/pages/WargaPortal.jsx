import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  MenuIcon,
  SearchIcon,
  ServiceIcon,
  ShieldCheckIcon,
  UploadIcon,
} from '../components/Icons';
import {
  DownloadSuccessModal,
  ReuploadFileModal,
  SubmissionSentModal,
} from '../components/ModalOverlay';
import { NotificationBell } from '../components/NotificationBell';
import { ProfileMenu } from '../components/ProfileMenu';
import {
  GsapScrollSequence,
  GsapSplitText,
  MotionPageEntrance,
} from '../components/ScrollRevealPrimitives';
import { useLenis } from '../context/useLenis';
import { downloadOfficialLetterDocument } from '../utils/pdfExport';
import './WargaPortal.css';

const ALUR_STEPS = [
  {
    step: '01',
    title: 'Pilih Layanan Surat',
    desc: 'Cari jenis surat keterangan sesuai kebutuhan Anda pada katalog layanan resmi Desa Sukamaju.',
  },
  {
    step: '02',
    title: 'Lengkapi Data & Unggah Berkas',
    desc: 'Data kependudukan terisi otomatis. Lampirkan dokumen persyaratan berformat PDF atau JPG maks. 2 MB.',
  },
  {
    step: '03',
    title: 'Verifikasi Petugas Desa',
    desc: 'Petugas desa memeriksa kelengkapan berkas dalam 1–2 hari kerja dan memberi catatan apabila perlu revisi.',
  },
  {
    step: '04',
    title: 'E-Sign Kepala Desa & Unduh',
    desc: 'Setelah disahkan secara digital dengan QR E-Sign, surat resmi langsung dapat diunduh dari rumah.',
  },
];

const INFO_ITEMS = [
  {
    badge: 'SLA Layanan',
    title: 'Verifikasi Cepat 1–2 Hari Kerja',
    desc: 'Pengajuan yang masuk pada hari kerja Senin–Jumat pukul 08.00–15.30 WIB diproses sesuai urutan antrean digital.',
  },
  {
    badge: 'Format Berkas',
    title: 'Validasi Dokumen & Privasi Warga',
    desc: 'Setiap lampiran KTP, KK, dan pengantar RT/RW dienkripsi serta hanya diakses oleh petugas verifikator berwenang.',
  },
  {
    badge: 'QR E-Sign',
    title: 'Keabsahan Dokumen Terverifikasi',
    desc: 'Setiap surat keluar memiliki nomor registrasi unik dan kode tanda tangan digital resmi Kepala Desa Sukamaju.',
  },
];

function StatusPill({ status }) {
  if (status === 'Selesai') {
    return <span className="pill pill-sage">Selesai</span>;
  }
  if (status === 'Perlu Perbaikan') {
    return <span className="pill pill-warning">Perlu Perbaikan</span>;
  }
  if (status === 'Terverifikasi') {
    return <span className="pill pill-sage">Diproses Kades</span>;
  }
  return <span className="pill pill-canvas">Diajukan</span>;
}

function StatusStepper({ status }) {
  // 1: Diajukan, 2: Diproses, 3: Disahkan, 4: Selesai
  const currentStep =
    status === 'Selesai'
      ? 4
      : status === 'Terverifikasi'
        ? 3
        : status === 'Perlu Perbaikan'
          ? 2
          : 1;

  const isRevision = status === 'Perlu Perbaikan';

  const steps = [
    { num: 1, label: 'Diajukan' },
    { num: 2, label: isRevision ? 'Revisi' : 'Diproses' },
    { num: 3, label: 'Disahkan' },
    { num: 4, label: 'Selesai' },
  ];

  return (
    <div className="stepper-row">
      {steps.map((step, index) => {
        const isDone = status === 'Selesai' ? true : step.num < currentStep;
        const isActive = step.num === currentStep && status !== 'Selesai';
        const isWarn = isRevision && step.num === 2;

        let dotClass = 'step-dot';
        if (isWarn) dotClass += ' step-dot--warning';
        else if (isDone) dotClass += ' step-dot--done';
        else if (isActive) dotClass += ' step-dot--active';

        return (
          <div key={step.num} style={{ display: 'contents' }}>
            <div className="step-item">
              <div className={dotClass}>
                {isDone ? <CheckIcon size={14} /> : isWarn ? '!' : step.num}
              </div>
              <span
                className={`step-label ${isActive || isDone || isWarn ? 'step-label--active' : ''}`}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`step-line ${step.num < currentStep || status === 'Selesai' ? 'step-line--done' : ''}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function WargaPortal({
  user,
  services,
  submissions,
  sessionLogs = [],
  onCreateSubmission,
  onReuploadRevision,
  onMarkDownloaded,
  onLogout,
  onSwitchDemoRole,
  onNotify,
}) {
  const { scrollTo } = useLenis();
  const [view, setView] = useState('beranda'); // 'beranda' | 'pengajuan'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSplitTab, setMobileSplitTab] = useState('form'); // 'form' | 'riwayat'
  const [searchQuery, setSearchQuery] = useState('');

  const activeServices = useMemo(
    () => services.filter((s) => s.active),
    [services],
  );

  const [selectedServiceId, setSelectedServiceId] = useState(
    () => activeServices[0]?.id || 'LYN-01',
  );

  const selectedService =
    activeServices.find((s) => s.id === selectedServiceId) ||
    activeServices[0] ||
    services[0];

  // Citizen's submissions
  const citizenSubmissions = useMemo(() => {
    return submissions.filter(
      (s) => s.userId === user.id || s.applicantName === user.name,
    );
  }, [submissions, user]);

  const revisionCount = useMemo(
    () => citizenSubmissions.filter((s) => s.status === 'Perlu Perbaikan').length,
    [citizenSubmissions],
  );

  const [trackedId, setTrackedId] = useState('REG-2026-004');
  const trackedSubmission =
    citizenSubmissions.find((s) => s.id === trackedId) ||
    citizenSubmissions[0] ||
    submissions[0];

  // Form fields
  const [nikValue, setNikValue] = useState(user.maskedNik || '3374 •••• •••• 0004');
  const [nameValue, setNameValue] = useState(user.name || "Fa'iq Damar");
  const [alamatValue, setAlamatValue] = useState(
    user.alamat || 'RT 03 / RW 05, Dusun Krajan, Desa Sukamaju',
  );
  const [keperluan, setKeperluan] = useState(
    'Melengkapi persyaratan pendaftaran sekolah anak.',
  );

  const [uploadedMap, setUploadedMap] = useState(() => ({
    'Scan KTP': { fileName: 'ktp_faiq.pdf', size: '420 KB', type: 'application/pdf' },
    'Scan KK': { fileName: 'kk_faiq.pdf', size: '680 KB', type: 'application/pdf' },
    'Pengantar RT/RW': {
      fileName: 'pengantar_rt.jpg',
      size: '510 KB',
      type: 'image/jpeg',
    },
  }));

  const fileInputRefs = useRef({});
  const catalogSectionRef = useRef(null);
  const heroPatternRef = useRef(null);
  const heroSearchRef = useRef(null);

  // Modals
  const [sentModalId, setSentModalId] = useState(null);
  const [downloadModalFile, setDownloadModalFile] = useState(null);
  const [reuploadTarget, setReuploadTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useLayoutEffect(() => {
    if (view !== 'beranda') return undefined;
    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      if (heroSearchRef.current) {
        gsap.from(heroSearchRef.current, {
          y: 18,
          opacity: 0,
          duration: 0.65,
          delay: 0.36,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }
      if (heroPatternRef.current) {
        gsap.to(heroPatternRef.current, {
          y: 44,
          rotation: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-banner',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
      }
    });

    return () => ctx.revert();
  }, [view]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeServices;
    return activeServices.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.shortName.toLowerCase().includes(q),
    );
  }, [activeServices, searchQuery]);

  const switchView = (nextView, splitTab = null) => {
    setView(nextView);
    if (splitTab) setMobileSplitTab(splitTab);
    setMobileMenuOpen(false);
    scrollTo(0, { immediate: true });
  };

  const openServiceApplication = (serviceId) => {
    setSelectedServiceId(serviceId);
    switchView('pengajuan', 'form');
  };

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredServices.length === 1) {
      openServiceApplication(filteredServices[0].id);
      return;
    }
    if (catalogSectionRef.current) {
      scrollTo(catalogSectionRef.current, { offset: -96 });
    }
  };

  const currentRequirements = selectedService?.requirements || [];
  const uploadedCount = currentRequirements.filter((r) => Boolean(uploadedMap[r.label])).length;

  const handleFileChange = (reqLabel, file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify?.(`Berkas ${reqLabel} melebihi batas 2 MB.`, { tone: 'warning' });
      return;
    }
    setUploadedMap((prev) => ({
      ...prev,
      [reqLabel]: {
        fileName: file.name,
        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        type: file.type || 'application/pdf',
        rawFile: file,
      },
    }));
  };

  const handleAutofillSampleFiles = () => {
    const slug = (nameValue || 'warga')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .slice(0, 10);
    const next = { ...uploadedMap };
    currentRequirements.forEach((req, idx) => {
      const ext = idx === currentRequirements.length - 1 ? 'jpg' : 'pdf';
      const cleanReq = req.label.toLowerCase().replace(/[^a-z0-9]/g, '_');
      next[req.label] = {
        fileName: `${cleanReq}_${slug}.${ext}`,
        size: '450 KB',
        type: ext === 'pdf' ? 'application/pdf' : 'image/jpeg',
      };
    });
    setUploadedMap(next);
    onNotify?.('Berkas contoh telah dilampirkan.', { tone: 'success' });
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!keperluan.trim()) {
      onNotify?.('Mohon isi kolom keperluan pengajuan.', { tone: 'warning' });
      return;
    }

    const missingRequired = currentRequirements.filter(
      (r) => r.required && !uploadedMap[r.label],
    );
    if (missingRequired.length > 0) {
      onNotify?.(`Harap unggah berkas wajib: ${missingRequired[0].label}`, {
        tone: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const filesPayload = currentRequirements
        .filter((r) => Boolean(uploadedMap[r.label]))
        .map((r) => ({
          key: r.label,
          ...uploadedMap[r.label],
        }));

      const created = await onCreateSubmission({
        user,
        service: selectedService,
        applicantName: nameValue,
        nik: nikValue,
        alamat: alamatValue,
        keperluan: keperluan.trim(),
        files: filesPayload,
      });

      setTrackedId(created.id);
      setSentModalId(created.id);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadLetter = (submission) => {
    downloadOfficialLetterDocument(submission);
    onMarkDownloaded?.(submission.id);
    setDownloadModalFile(`surat_${submission.id.toLowerCase()}.html`);
  };

  const handleReuploadSubmit = async (fileMeta) => {
    if (!reuploadTarget) return;
    setSubmitting(true);
    try {
      await onReuploadRevision({
        submissionId: reuploadTarget.id,
        targetKey: reuploadTarget.revisionTargetKey || 'Scan KK',
        fileMeta,
      });
      setTrackedId(reuploadTarget.id);
      setReuploadTarget(null);
      onNotify?.(`Berkas revisi ${reuploadTarget.id} berhasil dikirim ulang.`, {
        tone: 'success',
        title: 'Revisi Terkirim',
        submissionId: reuploadTarget.id,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNotificationSelect = (item) => {
    if (item?.submissionId) {
      setTrackedId(item.submissionId);
    }
    switchView('pengajuan', 'riwayat');
  };

  return (
    <div className="warga-shell">
      {/* Top Liquid Glass Navbar */}
      <header className="warga-navbar lg-glass no-print">
        <div className="warga-navbar-inner">
          <div className="warga-nav-left">
            <button
              type="button"
              className="brand-logo-btn"
              onClick={() => switchView('beranda')}
            >
              <span>SIP-Desa</span>
            </button>

            <nav className="warga-nav-links" aria-label="Navigasi Portal Warga">
              <button
                type="button"
                className={`warga-nav-link ${view === 'beranda' ? 'warga-nav-link--active' : ''}`}
                onClick={() => switchView('beranda')}
              >
                <span>Beranda</span>
                {view === 'beranda' && (
                  <motion.span
                    layoutId="warga-nav-underline"
                    className="warga-nav-underline"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                  />
                )}
              </button>
              <button
                type="button"
                className={`warga-nav-link ${view === 'pengajuan' ? 'warga-nav-link--active' : ''}`}
                onClick={() => switchView('pengajuan', 'riwayat')}
              >
                <span>Riwayat Pengajuan</span>
                {revisionCount > 0 && (
                  <span className="notif-badge" aria-label={`${revisionCount} perlu perbaikan`}>
                    {revisionCount}
                  </span>
                )}
                {view === 'pengajuan' && (
                  <motion.span
                    layoutId="warga-nav-underline"
                    className="warga-nav-underline"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                  />
                )}
              </button>
            </nav>
          </div>

          <div className="warga-nav-right">
            <NotificationBell
              role="warga"
              user={user}
              submissions={submissions}
              sessionLogs={sessionLogs}
              onSelectItem={handleNotificationSelect}
            />
            <ProfileMenu
              user={user}
              onLogout={onLogout}
              onSwitchDemoRole={onSwitchDemoRole}
            />
            <button
              type="button"
              className="mobile-menu-btn lg-glass"
              aria-label="Menu navigasi"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <CloseIcon size={18} /> : <MenuIcon size={20} />}
            </button>
          </div>
        </div>
        <span className="navbar-scroll-line" aria-hidden="true" />
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mobile-nav-drawer lg-glass-strong no-print"
          >
            <button
              type="button"
              className={`mobile-nav-btn ${view === 'beranda' ? 'mobile-nav-btn--active' : ''}`}
              onClick={() => switchView('beranda')}
            >
              <span>Beranda</span>
            </button>
            <button
              type="button"
              className={`mobile-nav-btn ${view === 'pengajuan' ? 'mobile-nav-btn--active' : ''}`}
              onClick={() => switchView('pengajuan', 'riwayat')}
            >
              <span>Riwayat Pengajuan</span>
              {revisionCount > 0 && <span className="notif-badge">{revisionCount}</span>}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="warga-main">
        <AnimatePresence mode="wait">
          {view === 'beranda' ? (
            <MotionPageEntrance
              key="beranda"
              style={{ display: 'flex', flexDirection: 'column', gap: 40 }}
            >
              {/* Liquid Glass Revision Alert Banner if any */}
              {revisionCount > 0 && (
                <div className="warga-revision-banner lg-glass">
                  <div className="warga-revision-banner-left">
                    <span className="warga-revision-orb">
                      <AlertIcon size={16} />
                    </span>
                    <div>
                      <div className="warga-revision-title">
                        Ada {revisionCount} pengajuan memerlukan perbaikan berkas
                      </div>
                      <div className="warga-revision-desc">
                        Silakan periksa catatan petugas desa dan unggah ulang dokumen yang diminta.
                      </div>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    className="btn btn-outline btn-sm"
                    onClick={() => switchView('pengajuan', 'riwayat')}
                  >
                    Lihat Riwayat
                  </motion.button>
                </div>
              )}

              {/* Hero Banner */}
              <section className="hero-banner">
                <svg
                  ref={heroPatternRef}
                  className="hero-banner-pattern"
                  viewBox="0 0 360 360"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="240" cy="120" r="140" stroke="#EBEBD8" strokeWidth="1.5" />
                  <circle cx="240" cy="120" r="95" stroke="#EBEBD8" strokeWidth="1.5" />
                  <circle cx="240" cy="120" r="50" stroke="#EBEBD8" strokeWidth="1.5" />
                </svg>

                <GsapSplitText
                  as="h1"
                  className="hero-title"
                  text="Layanan Administrasi Surat Desa Online"
                  triggerOnScroll={false}
                  delay={0.08}
                  stagger={0.055}
                />
                <GsapSplitText
                  as="p"
                  className="hero-subtitle"
                  mode="words"
                  text="Ajukan surat keterangan dari rumah tanpa antre"
                  triggerOnScroll={false}
                  delay={0.26}
                  stagger={0.035}
                />

                <form
                  ref={heroSearchRef}
                  className="hero-search-form lg-glass-strong"
                  onSubmit={handleHeroSearchSubmit}
                >
                  <SearchIcon size={18} color="#99a388" />
                  <input
                    type="text"
                    className="hero-search-input"
                    placeholder="Cari layanan, mis. surat domisili"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Cari layanan surat desa"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="hero-search-clear"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                    >
                      <CloseIcon size={14} />
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary">
                    Cari
                  </button>
                </form>
              </section>

              {/* Katalog Layanan */}
              <section
                ref={catalogSectionRef}
                style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
              >
                <div className="section-head-row">
                  <GsapSplitText
                    as="h2"
                    className="section-title"
                    text="Katalog Layanan"
                    triggerOnScroll
                    stagger={0.05}
                  />
                  <GsapSplitText
                    as="span"
                    className="section-meta"
                    mode="words"
                    text={
                      searchQuery.trim()
                        ? `Menampilkan ${filteredServices.length} dari ${activeServices.length} layanan`
                        : `${activeServices.length} layanan administrasi tersedia`
                    }
                    triggerOnScroll
                    stagger={0.025}
                  />
                </div>

                {filteredServices.length > 0 ? (
                  <GsapScrollSequence
                    className="catalog-grid"
                    triggerKey="beranda-catalog"
                    stagger={0.1}
                    y={26}
                  >
                    {filteredServices.map((svc) => (
                      <article
                        key={svc.id}
                        data-gsap-reveal
                        className="service-card"
                      >
                        <div className="service-card-top">
                          <div className="service-icon-box">
                            <ServiceIcon serviceId={svc.id} size={22} color="#5F6F47" />
                          </div>
                          <div>
                            <h3 className="service-card-title">{svc.name}</h3>
                            <p className="service-card-desc">{svc.description}</p>
                          </div>
                        </div>

                        <div className="service-card-bottom">
                          <span className="pill pill-canvas">
                            {svc.requirements.length} Syarat
                          </span>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            className="btn btn-primary"
                            onClick={() => openServiceApplication(svc.id)}
                          >
                            Ajukan Surat
                          </motion.button>
                        </div>
                      </article>
                    ))}
                  </GsapScrollSequence>
                ) : (
                  <div className="empty-catalog">
                    <p>
                      Tidak ada layanan yang cocok dengan kata kunci{' '}
                      <strong>&ldquo;{searchQuery}&rdquo;</strong>.
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSearchQuery('')}
                    >
                      Tampilkan Semua Layanan
                    </button>
                  </div>
                )}
              </section>

              {/* Alur Pelayanan Digital */}
              <section className="beranda-section">
                <div className="section-head-col">
                  <GsapSplitText
                    as="h2"
                    className="section-title"
                    text="Alur Pelayanan Surat Online"
                    triggerOnScroll
                    stagger={0.05}
                  />
                  <GsapSplitText
                    as="p"
                    className="section-lead-text"
                    mode="words"
                    text="Empat tahap transparan dari pengisian formulir hingga pengesahan tanda tangan elektronik Kepala Desa."
                    triggerOnScroll
                    delay={0.08}
                    stagger={0.024}
                  />
                </div>

                <GsapScrollSequence
                  className="alur-grid"
                  triggerKey="beranda-alur"
                  stagger={0.11}
                  y={28}
                >
                  {ALUR_STEPS.map((item) => (
                    <article key={item.step} data-gsap-reveal className="alur-card">
                      <span className="alur-step-badge">{item.step}</span>
                      <h3 className="alur-card-title">{item.title}</h3>
                      <p className="alur-card-desc">{item.desc}</p>
                    </article>
                  ))}
                </GsapScrollSequence>
              </section>

              {/* Informasi & Standar Layanan */}
              <section className="beranda-section">
                <div className="section-head-col">
                  <GsapSplitText
                    as="h2"
                    className="section-title"
                    text="Informasi & Ketentuan Pelayanan"
                    triggerOnScroll
                    stagger={0.05}
                  />
                  <GsapSplitText
                    as="p"
                    className="section-lead-text"
                    mode="words"
                    text="Standar mutu pelayanan administrasi kependudukan Pemerintah Desa Sukamaju."
                    triggerOnScroll
                    delay={0.08}
                    stagger={0.024}
                  />
                </div>

                <GsapScrollSequence
                  className="info-grid"
                  triggerKey="beranda-info"
                  stagger={0.12}
                  y={26}
                >
                  {INFO_ITEMS.map((info) => (
                    <article key={info.badge} data-gsap-reveal className="info-card">
                      <span className="pill pill-sage" style={{ alignSelf: 'flex-start' }}>
                        {info.badge}
                      </span>
                      <h3 className="info-card-title">{info.title}</h3>
                      <p className="info-card-desc">{info.desc}</p>
                    </article>
                  ))}
                </GsapScrollSequence>

                <GsapScrollSequence triggerKey="beranda-cta" stagger={0.1} y={24}>
                  <div data-gsap-reveal className="beranda-cta-glass lg-glass">
                    <div className="beranda-cta-left">
                      <div className="beranda-cta-icon">
                        <ShieldCheckIcon size={22} color="#5F6F47" />
                      </div>
                      <div>
                        <h3 className="beranda-cta-title">
                          Siap Mengajukan Surat Keterangan?
                        </h3>
                        <p className="beranda-cta-desc">
                          Pantau progres verifikasi petugas dan pengesahan Kepala Desa secara langsung dari ponsel Anda.
                        </p>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      className="btn btn-primary"
                      onClick={() => openServiceApplication(selectedService?.id || 'LYN-01')}
                    >
                      <span>Ajukan Sekarang</span>
                      <ArrowRightIcon size={15} />
                    </motion.button>
                  </div>
                </GsapScrollSequence>
              </section>
            </MotionPageEntrance>
          ) : (
            <MotionPageEntrance
              key="pengajuan"
              style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
            >
              <div className="pengajuan-header">
                <div className="breadcrumb-row">
                  <button
                    type="button"
                    className="breadcrumb-link"
                    onClick={() => switchView('beranda')}
                  >
                    Beranda
                  </button>
                  <span>/</span>
                  <span>Ajukan Surat</span>
                </div>

                <GsapSplitText
                  as="h1"
                  className="pengajuan-title"
                  text={`Pengajuan ${selectedService?.name || 'Surat Desa'}`}
                  triggerOnScroll={false}
                  delay={0.05}
                  stagger={0.045}
                />

                <div className="service-switcher-pills" aria-label="Pilih Jenis Surat">
                  {activeServices.map((svc) => {
                    const active = selectedService?.id === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        className={`service-switch-chip ${
                          active ? 'service-switch-chip--active' : ''
                        }`}
                        onClick={() => setSelectedServiceId(svc.id)}
                      >
                        {active && (
                          <motion.span
                            layoutId="service-chip-pill"
                            className="service-switch-chip-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          />
                        )}
                        <span className="service-switch-chip-label">{svc.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile switcher between Form and Status/History */}
              <div className="mobile-split-tabs">
                <button
                  type="button"
                  className={`mobile-split-tab ${mobileSplitTab === 'form' ? 'mobile-split-tab--active' : ''}`}
                  onClick={() => setMobileSplitTab('form')}
                >
                  Form Pengajuan
                </button>
                <button
                  type="button"
                  className={`mobile-split-tab ${mobileSplitTab === 'riwayat' ? 'mobile-split-tab--active' : ''}`}
                  onClick={() => setMobileSplitTab('riwayat')}
                >
                  Status &amp; Riwayat ({citizenSubmissions.length})
                </button>
              </div>

              <div className="pengajuan-columns">
                {/* Left Column: Form Pengajuan Digital */}
                <form
                  className={`form-card ${mobileSplitTab !== 'form' ? 'mobile-hide-col' : ''}`}
                  onSubmit={handleSubmitForm}
                >
                  <div>
                    <GsapSplitText
                      as="h2"
                      className="form-heading-title"
                      text="Form Pengajuan Digital"
                      triggerOnScroll
                      stagger={0.045}
                    />
                    <GsapSplitText
                      as="p"
                      className="form-heading-sub"
                      mode="words"
                      text="Data pemohon terisi otomatis dari data kependudukan."
                      triggerOnScroll
                      delay={0.08}
                      stagger={0.022}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="field-nik">
                      NIK
                    </label>
                    <input
                      id="field-nik"
                      type="text"
                      className="field-input-editable"
                      value={nikValue}
                      onChange={(e) => setNikValue(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="field-nama">
                      Nama Lengkap
                    </label>
                    <input
                      id="field-nama"
                      type="text"
                      className="field-input-editable"
                      value={nameValue}
                      onChange={(e) => setNameValue(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="field-alamat">
                      Alamat
                    </label>
                    <input
                      id="field-alamat"
                      type="text"
                      className="field-input-editable"
                      value={alamatValue}
                      onChange={(e) => setAlamatValue(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="field-keperluan">
                      Keperluan
                    </label>
                    <textarea
                      id="field-keperluan"
                      className="field-textarea"
                      placeholder="Jelaskan keperluan pengajuan surat..."
                      value={keperluan}
                      onChange={(e) => setKeperluan(e.target.value)}
                    />
                  </div>

                  <div className="field-group" style={{ gap: 10 }}>
                    <div className="berkas-head-row">
                      <span className="field-label">
                        Berkas Persyaratan · {uploadedCount} dari{' '}
                        {currentRequirements.length} terunggah
                      </span>
                      <button
                        type="button"
                        className="berkas-demo-fill"
                        onClick={handleAutofillSampleFiles}
                      >
                        Lampirkan berkas contoh
                      </button>
                    </div>

                    <div className="dropzone-list">
                      {currentRequirements.map((req) => {
                        const uploaded = uploadedMap[req.label];
                        return (
                          <div key={req.id}>
                            <input
                              ref={(el) => {
                                fileInputRefs.current[req.label] = el;
                              }}
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              style={{ display: 'none' }}
                              onChange={(e) =>
                                handleFileChange(req.label, e.target.files?.[0])
                              }
                            />
                            <div
                              role="button"
                              tabIndex={0}
                              className="dropzone-row"
                              onClick={() => fileInputRefs.current[req.label]?.click()}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  fileInputRefs.current[req.label]?.click();
                                }
                              }}
                            >
                              <UploadIcon size={17} color="#99A487" />
                              <div className="dropzone-row-text">
                                <div className="dropzone-row-title">
                                  {req.label}{' '}
                                  {!req.required && (
                                    <span
                                      style={{
                                        fontWeight: 500,
                                        fontSize: 12,
                                        color: 'var(--sage-muted)',
                                      }}
                                    >
                                      (Opsional)
                                    </span>
                                  )}
                                </div>
                                <div className="dropzone-row-sub">
                                  PDF / JPG, maks. 2 MB
                                </div>
                              </div>
                              {uploaded ? (
                                <span className="pill pill-sage dropzone-file-pill">
                                  ✓ {uploaded.fileName}
                                </span>
                              ) : (
                                <span className="pill pill-canvas">Pilih File</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.985 }}
                    className="btn btn-primary btn-lg btn-block"
                    disabled={submitting}
                  >
                    {submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan'}
                  </motion.button>
                </form>

                {/* Right Column: Pelacakan & Riwayat */}
                <div
                  className={`right-col-stack ${mobileSplitTab !== 'riwayat' ? 'mobile-hide-col' : ''}`}
                >
                  {/* Tracker Card */}
                  {trackedSubmission && (
                    <section className="tracker-card">
                      <GsapSplitText
                        as="h2"
                        className="tracker-title"
                        text="Pelacakan Status Pengajuan"
                        triggerOnScroll
                        stagger={0.045}
                      />
                      <p className="tracker-sub">
                        {trackedSubmission.id} · {trackedSubmission.serviceName}
                      </p>
                      <StatusStepper status={trackedSubmission.status} />
                    </section>
                  )}

                  <GsapSplitText
                    as="h3"
                    className="riwayat-heading"
                    text="Riwayat Pengajuan"
                    triggerOnScroll
                    stagger={0.045}
                  />

                  <GsapScrollSequence
                    className="riwayat-list-stack"
                    triggerKey={`riwayat-${view}`}
                    stagger={0.09}
                    y={20}
                  >
                    {citizenSubmissions.map((item) => {
                      const isSelected = trackedSubmission?.id === item.id;
                      return (
                        <article
                          key={item.id}
                          data-gsap-reveal
                          className={`riwayat-card ${isSelected ? 'riwayat-card--selected' : ''}`}
                          onClick={() => setTrackedId(item.id)}
                        >
                          <div className="riwayat-card-head">
                            <div>
                              <div className="riwayat-card-title">{item.serviceName}</div>
                              <div className="riwayat-card-meta">
                                {item.id} · {item.dateLabel}
                              </div>
                            </div>
                            <StatusPill status={item.status} />
                          </div>

                          {item.status === 'Selesai' && (
                            <div>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                className="btn btn-primary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadLetter(item);
                                }}
                              >
                                Unduh Surat PDF
                              </motion.button>
                            </div>
                          )}

                          {item.status === 'Perlu Perbaikan' && (
                            <>
                              <div className="alert-box alert-box--warning">
                                Catatan petugas: {item.note || 'Berkas perlu diunggah ulang'}
                              </div>
                              <div>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.97 }}
                                  className="btn btn-primary"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setReuploadTarget(item);
                                  }}
                                >
                                  Perbaiki Berkas
                                </motion.button>
                              </div>
                            </>
                          )}

                          {item.status === 'Diajukan' && (
                            <div className="riwayat-card-note">
                              Nomor registrasi {item.id} · menunggu verifikasi petugas
                            </div>
                          )}

                          {item.status === 'Terverifikasi' && (
                            <div className="riwayat-card-note">
                              Berkas terverifikasi petugas · menunggu pengesahan E-Sign Kepala Desa
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </GsapScrollSequence>
                </div>
              </div>
            </MotionPageEntrance>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <SubmissionSentModal
        open={Boolean(sentModalId)}
        submissionId={sentModalId}
        onClose={() => setSentModalId(null)}
        onViewStatus={() => {
          setSentModalId(null);
          setMobileSplitTab('riwayat');
        }}
        onSwitchToPetugas={
          user.isDemo
            ? () => {
                setSentModalId(null);
                onSwitchDemoRole?.('petugas');
              }
            : null
        }
      />

      <DownloadSuccessModal
        open={Boolean(downloadModalFile)}
        fileName={downloadModalFile}
        variant="letter"
        onClose={() => setDownloadModalFile(null)}
      />

      <ReuploadFileModal
        open={Boolean(reuploadTarget)}
        submission={reuploadTarget}
        loading={submitting}
        onClose={() => setReuploadTarget(null)}
        onSubmitFile={handleReuploadSubmit}
      />
    </div>
  );
}
