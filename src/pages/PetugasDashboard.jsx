import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CloseIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from '../components/Icons';
import {
  DownloadSuccessModal,
  EditRequirementsModal,
  ReturnedSuccessModal,
} from '../components/ModalOverlay';
import { NotificationBell } from '../components/NotificationBell';
import {
  GsapScrollSequence,
  GsapSplitText,
  MotionPageEntrance,
} from '../components/ScrollRevealPrimitives';
import { useLenis } from '../context/useLenis';
import { HISTORICAL_BASELINE } from '../data/seedData';
import { downloadOfficialLetterDocument } from '../utils/pdfExport';
import './PetugasDashboard.css';

function QueueStatusPill({ status }) {
  if (status === 'Perlu Perbaikan') {
    return <span className="pill pill-warning">Perlu Perbaikan</span>;
  }
  if (status === 'Terverifikasi') {
    return <span className="pill pill-sage">Terverifikasi</span>;
  }
  if (status === 'Selesai') {
    return <span className="pill pill-sage">Selesai</span>;
  }
  return <span className="pill pill-canvas">Diajukan</span>;
}

export function PetugasDashboard({
  user,
  services,
  submissions,
  sessionLogs = [],
  onReturnSubmission,
  onVerifySubmission,
  onUpdateRequirements,
  onMarkDownloaded,
  onLogout,
  onSwitchDemoRole,
  onNotify,
}) {
  const { scrollTo, lockScroll, unlockScroll } = useLenis();
  const [activeTab, setActiveTab] = useState('antrean'); // 'antrean' | 'layanan' | 'arsip'
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Queue state
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Diajukan' | 'Perlu Perbaikan'
  const [queueSearch, setQueueSearch] = useState('');
  const [selectedId, setSelectedId] = useState('REG-2026-004');
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1240 : true,
  );
  const [activeDocTabIdx, setActiveDocTabIdx] = useState(0);
  const [revisionNote, setRevisionNote] = useState('');
  const [noteError, setNoteError] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Archive search
  const [archiveSearch, setArchiveSearch] = useState('');

  // Modals
  const [returnedModalId, setReturnedModalId] = useState(null);
  const [downloadModalFile, setDownloadModalFile] = useState(null);
  const [editingService, setEditingService] = useState(null);

  useEffect(() => {
    const isOverlayDrawer =
      drawerOpen && typeof window !== 'undefined' && window.innerWidth < 1240;
    if (!isOverlayDrawer && !sidebarOpen) return undefined;
    lockScroll('petugas-overlay');
    return () => unlockScroll('petugas-overlay');
  }, [drawerOpen, sidebarOpen, lockScroll, unlockScroll]);

  const queueItems = useMemo(
    () =>
      submissions.filter(
        (s) => s.status === 'Diajukan' || s.status === 'Perlu Perbaikan',
      ),
    [submissions],
  );

  const archiveItems = useMemo(
    () => submissions.filter((s) => s.status === 'Selesai'),
    [submissions],
  );

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return queueItems.filter((item) => {
      const matchFilter = statusFilter === 'all' || item.status === statusFilter;
      const matchQuery =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.applicantName.toLowerCase().includes(q) ||
        item.serviceShort.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [queueItems, statusFilter, queueSearch]);

  const filteredArchive = useMemo(() => {
    const q = archiveSearch.trim().toLowerCase();
    if (!q) return archiveItems;
    return archiveItems.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.applicantName.toLowerCase().includes(q) ||
        item.serviceShort.toLowerCase().includes(q),
    );
  }, [archiveItems, archiveSearch]);

  const selectedSubmission =
    queueItems.find((i) => i.id === selectedId) || queueItems[0] || null;

  // Dynamic KPI counts synced with Figcraft baseline
  const kpiPendingCount =
    queueItems.filter((s) => s.status === 'Diajukan').length +
    HISTORICAL_BASELINE.extraQueueReview;
  const kpiRevisionCount =
    queueItems.filter((s) => s.status === 'Perlu Perbaikan').length +
    HISTORICAL_BASELINE.extraRevision;
  const kpiDoneCount =
    archiveItems.length + HISTORICAL_BASELINE.extraCompleted;
  const kpiTotalCount = kpiPendingCount + kpiRevisionCount + kpiDoneCount;

  const totalSyaratCount = services.reduce(
    (sum, s) => sum + s.requirements.length,
    0,
  );
  const downloadedArchiveCount =
    archiveItems.filter((i) => i.downloaded).length +
    HISTORICAL_BASELINE.extraDownloaded;

  const switchTab = (nextTab) => {
    setActiveTab(nextTab);
    setSidebarOpen(false);
    scrollTo(0, { immediate: true });
  };

  const inspectRow = (item) => {
    setSelectedId(item.id);
    setActiveDocTabIdx(0);
    setRevisionNote(item.note || '');
    setNoteError(false);
    setDrawerOpen(true);
  };

  const handleReturnClick = async () => {
    if (!selectedSubmission) return;
    if (!revisionNote.trim()) {
      setNoteError(true);
      return;
    }
    setNoteError(false);
    setProcessing(true);
    try {
      const activeFileKey =
        selectedSubmission.files?.[activeDocTabIdx]?.key || 'Berkas Persyaratan';
      await onReturnSubmission({
        submissionId: selectedSubmission.id,
        note: revisionNote.trim(),
        targetKey: activeFileKey,
      });
      setReturnedModalId(selectedSubmission.id);
    } finally {
      setProcessing(false);
    }
  };

  const handleVerifyClick = async () => {
    if (!selectedSubmission) return;
    setProcessing(true);
    try {
      await onVerifySubmission({ submissionId: selectedSubmission.id });
      onNotify?.(
        `${selectedSubmission.id} diverifikasi & diteruskan ke Kepala Desa.`,
        {
          tone: 'success',
          title: 'Berkas Terverifikasi',
          submissionId: selectedSubmission.id,
        },
      );
      setRevisionNote('');
      setNoteError(false);
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadArchive = (item) => {
    downloadOfficialLetterDocument(item);
    onMarkDownloaded?.(item.id);
    setDownloadModalFile(`surat_${item.id.toLowerCase()}.html`);
  };

  const handleSaveRequirements = async (nextRequirements) => {
    if (!editingService) return;
    setProcessing(true);
    try {
      await onUpdateRequirements({
        serviceId: editingService.id,
        requirements: nextRequirements,
      });
      setEditingService(null);
      onNotify?.(`Syarat ${editingService.shortName} berhasil diperbarui.`, {
        tone: 'success',
        title: 'Syarat Layanan Diperbarui',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleNotificationSelect = (item) => {
    setActiveTab('antrean');
    if (item?.submissionId) {
      const found = queueItems.find((q) => q.id === item.submissionId);
      if (found) {
        inspectRow(found);
        return;
      }
    }
    setDrawerOpen(true);
  };

  const activeDoc =
    selectedSubmission?.files?.[activeDocTabIdx] ||
    selectedSubmission?.files?.[0] ||
    null;

  return (
    <div className="petugas-shell">
      {/* Mobile Liquid Glass Bar */}
      <header className="petugas-mobile-bar lg-glass-dark no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="petugas-mobile-btn"
            aria-label="Buka menu petugas"
            onClick={() => setSidebarOpen(true)}
          >
            <MenuIcon size={20} />
          </button>
          <span style={{ fontWeight: 800, fontSize: 17 }}>SIP-Desa · Petugas</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <NotificationBell
            role="petugas"
            user={user}
            submissions={submissions}
            sessionLogs={sessionLogs}
            onSelectItem={handleNotificationSelect}
            darkTrigger
          />
          <span className="sidebar-count-badge">{kpiPendingCount} Antrean</span>
        </div>
      </header>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="sidebar-backdrop no-print"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`petugas-sidebar no-print ${sidebarOpen ? 'petugas-sidebar--open' : ''}`}
      >
        <div className="petugas-sidebar-top">
          <div className="petugas-brand-box">
            <div>
              <div className="petugas-brand-title">SIP-Desa</div>
              <div className="petugas-brand-sub">Portal Petugas Desa</div>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              aria-label="Tutup menu"
              onClick={() => setSidebarOpen(false)}
            >
              <CloseIcon size={16} />
            </button>
          </div>

          {[
            { id: 'antrean', label: 'Antrean Pengajuan', badge: kpiPendingCount },
            { id: 'layanan', label: 'Kelola Layanan & Syarat' },
            { id: 'arsip', label: 'Arsip Surat' },
          ].map((nav) => {
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                className={`sidebar-nav-btn ${active ? 'sidebar-nav-btn--active' : ''}`}
                onClick={() => switchTab(nav.id)}
              >
                {active && (
                  <motion.span
                    layoutId="petugas-sidebar-pill"
                    className="sidebar-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="sidebar-nav-label">{nav.label}</span>
                {typeof nav.badge === 'number' && (
                  <span className="sidebar-count-badge sidebar-nav-label">
                    {nav.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="petugas-sidebar-foot">
          <div className="sidebar-user-card">
            <div className="sidebar-user-avatar">{user.initials || 'RK'}</div>
            <div style={{ minWidth: 0 }}>
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-role">{user.roleLabel}</div>
            </div>
          </div>

          <div className="sidebar-action-row">
            {user.isDemo && onSwitchDemoRole && (
              <>
                <button
                  type="button"
                  className="sidebar-foot-btn"
                  onClick={() => onSwitchDemoRole('kepala_desa')}
                >
                  <UserIcon size={14} />
                  <span>Pratinjau Kepala Desa</span>
                </button>
                <button
                  type="button"
                  className="sidebar-foot-btn"
                  onClick={() => onSwitchDemoRole('warga')}
                >
                  <UserIcon size={14} />
                  <span>Pratinjau Portal Warga</span>
                </button>
              </>
            )}
            <button type="button" className="sidebar-foot-btn" onClick={onLogout}>
              <LogOutIcon size={14} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Workspace (Main + Drawer Preview) */}
      <div className="petugas-workspace">
        <main className="petugas-main">
          <AnimatePresence mode="wait">
            {activeTab === 'antrean' && (
              <MotionPageEntrance
                key="antrean"
                style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
              >
                <div className="petugas-header-row">
                  <div>
                    <GsapSplitText
                      as="h1"
                      className="petugas-page-title"
                      text="Dashboard Petugas"
                      triggerOnScroll={false}
                      delay={0.04}
                      stagger={0.055}
                    />
                    <GsapSplitText
                      as="p"
                      className="petugas-page-sub"
                      mode="words"
                      text="Senin, 30 November 2026"
                      triggerOnScroll={false}
                      delay={0.14}
                      stagger={0.03}
                    />
                  </div>

                  <div className="petugas-toolbar">
                    <div className="inline-search-box lg-glass">
                      <SearchIcon size={15} color="#6B7757" />
                      <input
                        type="text"
                        placeholder="Cari no. pengajuan / nama..."
                        value={queueSearch}
                        onChange={(e) => setQueueSearch(e.target.value)}
                      />
                    </div>
                    {[
                      { id: 'all', label: 'Semua' },
                      { id: 'Diajukan', label: 'Diajukan' },
                      { id: 'Perlu Perbaikan', label: 'Perlu Perbaikan' },
                    ].map((chip) => {
                      const active = statusFilter === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          className={`filter-chip ${active ? 'filter-chip--active' : ''}`}
                          onClick={() => setStatusFilter(chip.id)}
                        >
                          {active && (
                            <motion.span
                              layoutId="petugas-filter-pill"
                              className="filter-chip-pill"
                              transition={{ type: 'spring', stiffness: 430, damping: 32 }}
                            />
                          )}
                          <span className="filter-chip-label">{chip.label}</span>
                        </button>
                      );
                    })}
                    <div className="petugas-desktop-bell">
                      <NotificationBell
                        role="petugas"
                        user={user}
                        submissions={submissions}
                        sessionLogs={sessionLogs}
                        onSelectItem={handleNotificationSelect}
                      />
                    </div>
                  </div>
                </div>

                <GsapScrollSequence
                  className="kpi-grid-4"
                  triggerKey="petugas-kpi-antrean"
                  stagger={0.08}
                  y={20}
                >
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Total Pengajuan</span>
                    <span className="kpi-value">{kpiTotalCount}</span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Perlu Verifikasi</span>
                    <span className="kpi-value">{kpiPendingCount}</span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Perlu Perbaikan</span>
                    <span className="kpi-value">{kpiRevisionCount}</span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Selesai</span>
                    <span className="kpi-value">{kpiDoneCount}</span>
                  </div>
                </GsapScrollSequence>

                <section className="table-card">
                  <div className="table-card-head">
                    <GsapSplitText
                      as="h2"
                      className="table-card-title"
                      text="Antrean Verifikasi Berkas"
                      triggerOnScroll
                      stagger={0.045}
                    />
                    {!drawerOpen && selectedSubmission && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        className="btn btn-outline btn-sm"
                        onClick={() => setDrawerOpen(true)}
                      >
                        Buka Panel Periksa
                      </motion.button>
                    )}
                  </div>

                  <GsapScrollSequence
                    className="table-scroll"
                    data-lenis-prevent
                    triggerKey="antrean-table"
                    stagger={0.055}
                    y={14}
                  >
                    <table className="desa-table">
                      <thead>
                        <tr>
                          <th>No. Pengajuan</th>
                          <th>Nama Pemohon</th>
                          <th>Jenis Surat</th>
                          <th>Tanggal</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredQueue.map((row) => {
                          const isSelected = selectedSubmission?.id === row.id;
                          return (
                            <tr
                              key={row.id}
                              data-gsap-reveal
                              className={isSelected ? 'row-selected' : ''}
                              onClick={() => inspectRow(row)}
                            >
                              <td className="cell-code">{row.id}</td>
                              <td>{row.applicantName}</td>
                              <td>{row.serviceShort}</td>
                              <td className="cell-date">{row.shortDate}</td>
                              <td>
                                <QueueStatusPill status={row.status} />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    inspectRow(row);
                                  }}
                                >
                                  Periksa
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredQueue.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              style={{
                                textAlign: 'center',
                                padding: '32px 20px',
                                color: 'var(--sage-muted)',
                              }}
                            >
                              Tidak ada pengajuan dalam antrean yang sesuai.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </GsapScrollSequence>

                  {/* Mobile Card Fallback */}
                  <GsapScrollSequence
                    className="mobile-card-list"
                    triggerKey="antrean-mobile"
                    stagger={0.06}
                    y={14}
                  >
                    {filteredQueue.map((row) => {
                      const isSelected = selectedSubmission?.id === row.id;
                      return (
                        <div
                          key={row.id}
                          data-gsap-reveal
                          className={`mobile-row-card ${isSelected ? 'mobile-row-card--selected' : ''}`}
                        >
                          <div className="mobile-row-top">
                            <div>
                              <div className="cell-code">{row.id}</div>
                              <div style={{ fontWeight: 600 }}>{row.applicantName}</div>
                              <div style={{ fontSize: 12.5, color: 'var(--sage-muted)' }}>
                                {row.serviceShort} · {row.shortDate}
                              </div>
                            </div>
                            <QueueStatusPill status={row.status} />
                          </div>
                          <div className="mobile-row-bottom">
                            <span style={{ fontSize: 12, color: 'var(--sage-muted)' }}>
                              {row.files?.length || 0} berkas terlampir
                            </span>
                            <button
                              type="button"
                              className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                              onClick={() => inspectRow(row)}
                            >
                              Periksa
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </GsapScrollSequence>
                </section>
              </MotionPageEntrance>
            )}

            {activeTab === 'layanan' && (
              <MotionPageEntrance
                key="layanan"
                style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
              >
                <div className="petugas-header-row">
                  <div>
                    <GsapSplitText
                      as="h1"
                      className="petugas-page-title"
                      text="Kelola Layanan & Syarat"
                      triggerOnScroll={false}
                      delay={0.04}
                      stagger={0.05}
                    />
                    <GsapSplitText
                      as="p"
                      className="petugas-page-sub"
                      mode="words"
                      text="Atur jenis surat dan berkas persyaratan yang tampil di portal warga."
                      triggerOnScroll={false}
                      delay={0.14}
                      stagger={0.024}
                    />
                  </div>
                  <div className="petugas-desktop-bell">
                    <NotificationBell
                      role="petugas"
                      user={user}
                      submissions={submissions}
                      sessionLogs={sessionLogs}
                      onSelectItem={handleNotificationSelect}
                    />
                  </div>
                </div>

                <GsapScrollSequence
                  className="kpi-grid-3"
                  triggerKey="petugas-kpi-layanan"
                  stagger={0.08}
                  y={20}
                >
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Total Layanan</span>
                    <span className="kpi-value">{services.length}</span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Layanan Aktif</span>
                    <span className="kpi-value">
                      {services.filter((s) => s.active).length}
                    </span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Total Syarat Berkas</span>
                    <span className="kpi-value">{totalSyaratCount}</span>
                  </div>
                </GsapScrollSequence>

                <section className="table-card">
                  <div className="table-card-head">
                    <GsapSplitText
                      as="h2"
                      className="table-card-title"
                      text="Daftar Layanan Surat"
                      triggerOnScroll
                      stagger={0.045}
                    />
                  </div>

                  <GsapScrollSequence
                    className="table-scroll"
                    data-lenis-prevent
                    triggerKey="layanan-table"
                    stagger={0.06}
                    y={14}
                  >
                    <table className="desa-table">
                      <thead>
                        <tr>
                          <th>Kode</th>
                          <th>Layanan</th>
                          <th>Syarat Berkas</th>
                          <th>Diperbarui</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.map((svc, idx) => (
                          <tr
                            key={svc.id}
                            data-gsap-reveal
                            className={idx === 0 ? 'row-selected' : ''}
                            onClick={() => setEditingService(svc)}
                          >
                            <td className="cell-code">{svc.kode}</td>
                            <td style={{ fontWeight: 500 }}>{svc.name}</td>
                            <td style={{ color: 'var(--forest-dark)' }}>
                              {svc.requirements.map((r) => r.label).join(', ')}
                            </td>
                            <td className="cell-date">{svc.updatedAt}</td>
                            <td>
                              <span className="pill pill-sage">
                                {svc.active ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className={`btn btn-sm ${idx === 0 ? 'btn-primary' : 'btn-outline'}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingService(svc);
                                }}
                              >
                                Edit Syarat
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </GsapScrollSequence>

                  <div className="mobile-card-list">
                    {services.map((svc, idx) => (
                      <div key={svc.id} className="mobile-row-card">
                        <div className="mobile-row-top">
                          <div>
                            <div className="cell-code">{svc.kode}</div>
                            <div style={{ fontWeight: 600 }}>{svc.name}</div>
                          </div>
                          <span className="pill pill-sage">Aktif</span>
                        </div>
                        <div style={{ fontSize: 12.5, color: 'var(--sage-muted)' }}>
                          Syarat: {svc.requirements.map((r) => r.label).join(', ')}
                        </div>
                        <div className="mobile-row-bottom">
                          <span style={{ fontSize: 12, color: 'var(--sage-muted)' }}>
                            Diperbarui {svc.updatedAt}
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${idx === 0 ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => setEditingService(svc)}
                          >
                            Edit Syarat
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </MotionPageEntrance>
            )}

            {activeTab === 'arsip' && (
              <MotionPageEntrance
                key="arsip"
                style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
              >
                <div className="petugas-header-row">
                  <div>
                    <GsapSplitText
                      as="h1"
                      className="petugas-page-title"
                      text="Arsip Surat"
                      triggerOnScroll={false}
                      delay={0.04}
                      stagger={0.05}
                    />
                    <GsapSplitText
                      as="p"
                      className="petugas-page-sub"
                      mode="words"
                      text="Surat yang sudah disahkan dan selesai diproses. Unduh ulang kapan saja."
                      triggerOnScroll={false}
                      delay={0.14}
                      stagger={0.024}
                    />
                  </div>

                  <div className="petugas-toolbar">
                    <div className="inline-search-box lg-glass">
                      <SearchIcon size={15} color="#6B7757" />
                      <input
                        type="text"
                        placeholder="Cari arsip nomor / nama..."
                        value={archiveSearch}
                        onChange={(e) => setArchiveSearch(e.target.value)}
                      />
                    </div>
                    <div className="petugas-desktop-bell">
                      <NotificationBell
                        role="petugas"
                        user={user}
                        submissions={submissions}
                        sessionLogs={sessionLogs}
                        onSelectItem={handleNotificationSelect}
                      />
                    </div>
                  </div>
                </div>

                <GsapScrollSequence
                  className="kpi-grid-3"
                  triggerKey="petugas-kpi-arsip"
                  stagger={0.08}
                  y={20}
                >
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Total Arsip</span>
                    <span className="kpi-value">{kpiDoneCount}</span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Disahkan E-Sign</span>
                    <span className="kpi-value">{kpiDoneCount}</span>
                  </div>
                  <div className="kpi-card" data-gsap-reveal>
                    <span className="kpi-label">Diunduh Warga</span>
                    <span className="kpi-value">{downloadedArchiveCount}</span>
                  </div>
                </GsapScrollSequence>

                <section className="table-card">
                  <div className="table-card-head">
                    <GsapSplitText
                      as="h2"
                      className="table-card-title"
                      text="Arsip Surat Selesai"
                      triggerOnScroll
                      stagger={0.045}
                    />
                  </div>

                  <GsapScrollSequence
                    className="table-scroll"
                    data-lenis-prevent
                    triggerKey="arsip-table"
                    stagger={0.055}
                    y={14}
                  >
                    <table className="desa-table">
                      <thead>
                        <tr>
                          <th>No. Pengajuan</th>
                          <th>Nama Pemohon</th>
                          <th>Jenis Surat</th>
                          <th>Tanggal</th>
                          <th>Status</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredArchive.map((row, idx) => (
                          <tr
                            key={row.id}
                            data-gsap-reveal
                            className={idx === 0 ? 'row-selected' : ''}
                          >
                            <td className="cell-code">{row.id}</td>
                            <td>{row.applicantName}</td>
                            <td>{row.serviceShort}</td>
                            <td className="cell-date">{row.shortDate}</td>
                            <td>
                              <span className="pill pill-sage">Selesai</span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className={`btn btn-sm ${idx === 0 ? 'btn-primary' : 'btn-outline'}`}
                                onClick={() => handleDownloadArchive(row)}
                              >
                                Unduh PDF
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </GsapScrollSequence>

                  <div className="mobile-card-list">
                    {filteredArchive.map((row, idx) => (
                      <div key={row.id} className="mobile-row-card">
                        <div className="mobile-row-top">
                          <div>
                            <div className="cell-code">{row.id}</div>
                            <div style={{ fontWeight: 600 }}>{row.applicantName}</div>
                            <div style={{ fontSize: 12.5, color: 'var(--sage-muted)' }}>
                              {row.serviceShort} · {row.shortDate}
                            </div>
                          </div>
                          <span className="pill pill-sage">Selesai</span>
                        </div>
                        <div className="mobile-row-bottom">
                          <span style={{ fontSize: 12, color: 'var(--sage-muted)' }}>
                            {row.letterNumber}
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${idx === 0 ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleDownloadArchive(row)}
                          >
                            Unduh PDF
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </MotionPageEntrance>
            )}
          </AnimatePresence>
        </main>

        {/* Right Liquid Glass Drawer Preview on Antrean Tab */}
        <AnimatePresence>
          {activeTab === 'antrean' && drawerOpen && selectedSubmission && (
            <>
              <motion.div
                key="drawer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="drawer-backdrop no-print"
                onClick={() => setDrawerOpen(false)}
              />
              <motion.aside
                key="drawer-panel"
                data-lenis-prevent
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                className="drawer-preview lg-glass-strong no-print"
                aria-label="Panel Periksa Berkas"
              >
                <div className="drawer-head">
                  <div>
                    <h2 className="drawer-title">Periksa Berkas</h2>
                    <p className="drawer-sub">
                      {selectedSubmission.id} · {selectedSubmission.serviceName}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="drawer-close-btn"
                    aria-label="Tutup panel periksa"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <CloseIcon size={18} />
                  </button>
                </div>

                <div className="drawer-applicant-box">
                  <strong>{selectedSubmission.applicantName}</strong>
                  <span>{selectedSubmission.nik}</span>
                  <span style={{ color: 'var(--sage-muted)' }}>
                    Keperluan: {selectedSubmission.keperluan}
                  </span>
                </div>

                <div className="drawer-tabs" role="tablist">
                  {(selectedSubmission.files || []).map((file, idx) => (
                    <button
                      key={file.key}
                      type="button"
                      role="tab"
                      aria-selected={activeDocTabIdx === idx}
                      className={`drawer-tab ${activeDocTabIdx === idx ? 'drawer-tab--active' : ''}`}
                      onClick={() => setActiveDocTabIdx(idx)}
                    >
                      {file.key.replace('/RW', '')}
                    </button>
                  ))}
                </div>

                <div className="drawer-doc-frame">
                  <div className="drawer-doc-paper">
                    <div className="doc-paper-badge">
                      {activeDoc?.key || 'DOKUMEN PERSYARATAN'}
                    </div>
                    <div className="doc-paper-meta">
                      {selectedSubmission.applicantName}
                    </div>
                    <div className="doc-paper-line" />
                    <div className="doc-paper-line" />
                    <div className="doc-paper-line doc-paper-line--short" />
                    <div className="doc-paper-line" />
                    <div className="doc-paper-line doc-paper-line--short" />
                    <div className="doc-paper-line" />
                  </div>
                  <span className="doc-paper-caption">
                    {activeDoc
                      ? `${activeDoc.fileName} (${activeDoc.size})`
                      : 'Tidak ada lampiran'}
                  </span>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="catatan-perbaikan">
                    Catatan Perbaikan
                  </label>
                  <textarea
                    id="catatan-perbaikan"
                    className="drawer-note-textarea"
                    placeholder="Tulis alasan jika berkas perlu diperbaiki"
                    value={revisionNote}
                    onChange={(e) => {
                      setRevisionNote(e.target.value);
                      if (e.target.value.trim()) setNoteError(false);
                    }}
                  />
                  <span
                    className={`drawer-helper ${noteError ? 'drawer-helper--error' : ''}`}
                  >
                    {noteError
                      ? 'Mohon isi catatan alasan perbaikan sebelum mengembalikan berkas.'
                      : 'Wajib diisi jika berkas dikembalikan ke pemohon.'}
                  </span>
                </div>

                <div className="drawer-actions">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    className="btn btn-outline btn-block"
                    onClick={handleReturnClick}
                    disabled={processing}
                  >
                    Kembalikan Berkas
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    className="btn btn-primary btn-block"
                    onClick={handleVerifyClick}
                    disabled={processing}
                  >
                    {processing
                      ? 'Memproses...'
                      : 'Verifikasi & Buat Draf Surat'}
                  </motion.button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Overlays */}
      <ReturnedSuccessModal
        open={Boolean(returnedModalId)}
        submissionId={returnedModalId}
        onClose={() => setReturnedModalId(null)}
        onSwitchToWarga={
          user.isDemo
            ? () => {
                setReturnedModalId(null);
                onSwitchDemoRole?.('warga');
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

      <EditRequirementsModal
        open={Boolean(editingService)}
        service={editingService}
        loading={processing}
        onClose={() => setEditingService(null)}
        onSave={handleSaveRequirements}
      />
    </div>
  );
}
