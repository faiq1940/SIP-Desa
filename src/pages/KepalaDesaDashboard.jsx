import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import { QrCodeIcon } from '../components/Icons';
import {
  ConfirmSignModal,
  DownloadSuccessModal,
  SignedSuccessModal,
} from '../components/ModalOverlay';
import { NotificationBell } from '../components/NotificationBell';
import { ProfileMenu } from '../components/ProfileMenu';
import {
  GsapScrollSequence,
  GsapSplitText,
} from '../components/ScrollRevealPrimitives';
import {
  downloadMonthlyReportDocument,
  getOfficialLetterClosing,
  getOfficialLetterTitle,
} from '../utils/pdfExport';
import './KepalaDesaDashboard.css';

export function KepalaDesaDashboard({
  user,
  submissions,
  chartData,
  signedThisSessionCounts,
  sessionLogs = [],
  onSignSubmission,
  onLogout,
  onSwitchDemoRole,
}) {
  const verifiedQueue = useMemo(
    () => submissions.filter((s) => s.status === 'Terverifikasi'),
    [submissions],
  );

  const [selectedId, setSelectedId] = useState(
    () => verifiedQueue[0]?.id || 'REG-2026-008',
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signedModalItem, setSignedModalItem] = useState(null);
  const [reportModalFile, setReportModalFile] = useState(null);
  const [signing, setSigning] = useState(false);
  const chartWrapRef = useRef(null);

  const selectedLetter =
    verifiedQueue.find((s) => s.id === selectedId) || verifiedQueue[0] || null;

  const liveChartData = useMemo(() => {
    return chartData.map((row) => {
      const extra = signedThisSessionCounts?.[row.key] || 0;
      return {
        ...row,
        nov: row.nov + extra,
      };
    });
  }, [chartData, signedThisSessionCounts]);

  const maxChartValue = useMemo(() => {
    const all = liveChartData.flatMap((d) => [d.okt, d.nov]);
    return Math.max(14, ...all);
  }, [liveChartData]);

  const totalNov = liveChartData.reduce((sum, d) => sum + d.nov, 0);
  const totalOkt = liveChartData.reduce((sum, d) => sum + d.okt, 0);

  useLayoutEffect(() => {
    const root = chartWrapRef.current;
    if (!root) return undefined;
    const prefersReduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const bars = root.querySelectorAll('.bar-rect');
      if (bars.length === 0) return;

      gsap.from(bars, {
        scaleY: 0,
        transformOrigin: 'bottom center',
        duration: 0.72,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: root,
          start: 'top 90%',
          once: true,
        },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const handleConfirmSign = async () => {
    if (!selectedLetter) return;
    setSigning(true);
    try {
      const signed = await onSignSubmission({
        submissionId: selectedLetter.id,
        signerName: user.name,
        serviceId: selectedLetter.serviceId,
      });
      setConfirmOpen(false);
      setSignedModalItem(signed || selectedLetter);
    } finally {
      setSigning(false);
    }
  };

  const handleExportReport = () => {
    const summary = `Total bulan ini ${totalNov} surat, bulan lalu ${totalOkt} surat.`;
    downloadMonthlyReportDocument(liveChartData, summary);
    setReportModalFile('laporan_pelayanan_nov_2026.html');
  };

  const handleNotificationSelect = (item) => {
    if (item?.submissionId) {
      setSelectedId(item.submissionId);
    }
  };

  return (
    <div className="kades-shell">
      {/* Liquid Glass Header */}
      <header className="kades-header lg-glass no-print">
        <div className="kades-header-inner">
          <div className="kades-header-left">
            <span className="kades-brand">SIP-Desa</span>
            <span className="pill pill-dark">Kepala Desa</span>
          </div>

          <div className="kades-header-right">
            <NotificationBell
              role="kepala_desa"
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
          </div>
        </div>
        <span className="navbar-scroll-line" aria-hidden="true" />
      </header>

      <main className="kades-main">
        <div>
          <GsapSplitText
            as="h1"
            className="kades-title"
            text="Pengesahan & Laporan"
            triggerOnScroll={false}
            delay={0.05}
            stagger={0.055}
          />
          <GsapSplitText
            as="p"
            className="kades-subtitle"
            mode="words"
            text="Tinjau surat yang sudah diverifikasi petugas dan pantau layanan desa."
            triggerOnScroll={false}
            delay={0.16}
            stagger={0.024}
          />
        </div>

        <div className="kades-columns">
          {/* Left Panel: Panel Pengesahan Surat */}
          <section className="kades-panel">
            <div className="panel-head-row">
              <GsapSplitText
                as="h2"
                className="panel-title"
                text="Panel Pengesahan Surat"
                triggerOnScroll
                stagger={0.045}
              />
              {verifiedQueue.length > 0 ? (
                <span className="pill pill-warning">
                  {verifiedQueue.length} Menunggu
                </span>
              ) : (
                <span className="pill pill-sage">Semua Disahkan</span>
              )}
            </div>

            {verifiedQueue.length > 0 ? (
              <>
                <GsapScrollSequence
                  className="verif-queue-list"
                  triggerKey={`kades-q-${verifiedQueue.length}`}
                  stagger={0.07}
                  y={16}
                >
                  {verifiedQueue.map((item) => {
                    const active = selectedLetter?.id === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        data-gsap-reveal
                        whileTap={{ scale: 0.985 }}
                        className={`verif-queue-item ${active ? 'verif-queue-item--active' : ''}`}
                        onClick={() => setSelectedId(item.id)}
                      >
                        <div>
                          <div className="verif-item-code">
                            {item.id} · {item.serviceName}
                          </div>
                          <div className="verif-item-name">{item.applicantName}</div>
                        </div>
                        <span className="pill pill-canvas">Terverifikasi</span>
                      </motion.button>
                    );
                  })}
                </GsapScrollSequence>

                {selectedLetter && (
                  <>
                    {/* Official Letter Preview */}
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedLetter.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        className="letter-paper"
                      >
                        <div className="letter-kop">
                          <div className="letter-kop-kab">
                            PEMERINTAH KABUPATEN CONTOH
                          </div>
                          <div className="letter-kop-desa">DESA SUKAMAJU</div>
                          <div className="letter-kop-addr">
                            Jl. Raya Desa No. 1, Kecamatan Sukamaju
                          </div>
                        </div>

                        <div className="letter-heading">
                          <div className="letter-heading-title">
                            {getOfficialLetterTitle(
                              selectedLetter.serviceId,
                              selectedLetter.serviceName,
                            )}
                          </div>
                          <div className="letter-heading-no">
                            Nomor: {selectedLetter.letterNumber || '470/012/XI/2026'}
                          </div>
                        </div>

                        <p className="letter-body-p">
                          Yang bertanda tangan di bawah ini, Kepala Desa Sukamaju,
                          menerangkan bahwa:
                        </p>

                        <div className="letter-data-grid">
                          <div className="letter-data-row">
                            <span className="letter-data-label">Nama</span>
                            <span className="letter-data-val">
                              : {selectedLetter.applicantName}
                            </span>
                          </div>
                          <div className="letter-data-row">
                            <span className="letter-data-label">NIK</span>
                            <span className="letter-data-val">
                              : {selectedLetter.nik}
                            </span>
                          </div>
                          <div className="letter-data-row">
                            <span className="letter-data-label">Alamat</span>
                            <span className="letter-data-val">
                              : {selectedLetter.alamat}
                            </span>
                          </div>
                          <div className="letter-data-row">
                            <span className="letter-data-label">Keperluan</span>
                            <span className="letter-data-val">
                              : {selectedLetter.keperluan}
                            </span>
                          </div>
                        </div>

                        <p className="letter-body-p">
                          {getOfficialLetterClosing(selectedLetter.serviceId)}
                        </p>

                        <div className="letter-sign-row">
                          <div className="letter-sign-block">
                            <div className="letter-sign-date">
                              Sukamaju, {selectedLetter.dateLabel || '30 November 2026'}
                              <br />
                              Kepala Desa
                            </div>
                            <div className="letter-esign-box">
                              <QrCodeIcon size={20} color="#99A487" />
                              <span>Tanda Tangan Digital / QR E-Sign</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      className="btn btn-primary btn-lg btn-block"
                      onClick={() => setConfirmOpen(true)}
                    >
                      Sahkan Surat (E-Sign)
                    </motion.button>
                  </>
                )}
              </>
            ) : (
              <div className="empty-verif-box lg-glass">
                Semua surat yang telah diverifikasi petugas sudah disahkan. Surat baru
                akan muncul di sini setelah petugas melakukan verifikasi.
              </div>
            )}
          </section>

          {/* Right Panel: Laporan Pelayanan Otomatis */}
          <section className="kades-panel">
            <div>
              <GsapSplitText
                as="h2"
                className="panel-title"
                text="Laporan Pelayanan Otomatis"
                triggerOnScroll
                stagger={0.045}
              />
              <GsapSplitText
                as="p"
                className="panel-sub"
                mode="words"
                text="Jumlah surat per kategori, Oktober vs November 2026"
                triggerOnScroll
                delay={0.08}
                stagger={0.024}
              />
            </div>

            <div className="chart-legend">
              <span className="legend-item">
                <span className="legend-swatch legend-swatch--okt" />
                Oktober
              </span>
              <span className="legend-item">
                <span className="legend-swatch legend-swatch--nov" />
                November
              </span>
            </div>

            <div
              ref={chartWrapRef}
              className="bar-chart-wrap"
              aria-label="Grafik jumlah surat per kategori"
            >
              <div className="bar-chart-grid" aria-hidden="true">
                <div className="bar-chart-gridline" />
                <div className="bar-chart-gridline" />
                <div className="bar-chart-gridline" />
                <div className="bar-chart-gridline" />
              </div>

              <div className="bar-chart-groups">
                {liveChartData.map((group) => {
                  const oktPct = Math.round((group.okt / maxChartValue) * 100);
                  const novPct = Math.round((group.nov / maxChartValue) * 100);
                  return (
                    <div key={group.key} className="bar-group">
                      <div className="bar-pair">
                        <div className="bar-col" title={`Oktober: ${group.okt} surat`}>
                          <span className="bar-val">{group.okt}</span>
                          <div
                            className="bar-rect bar-rect--okt"
                            style={{ height: `${Math.max(10, oktPct * 1.48)}px` }}
                          />
                        </div>
                        <div className="bar-col" title={`November: ${group.nov} surat`}>
                          <span className="bar-val">{group.nov}</span>
                          <div
                            className="bar-rect bar-rect--nov"
                            style={{ height: `${Math.max(10, novPct * 1.48)}px` }}
                          />
                        </div>
                      </div>
                      <span className="bar-cat-label">{group.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="chart-summary">
              Total bulan ini {totalNov} surat, bulan lalu {totalOkt} surat.
            </p>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              className="btn btn-primary btn-lg btn-block"
              onClick={handleExportReport}
            >
              Ekspor Laporan PDF
            </motion.button>
          </section>
        </div>
      </main>

      {/* Modals */}
      <ConfirmSignModal
        open={confirmOpen}
        submission={selectedLetter}
        loading={signing}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSign}
      />

      <SignedSuccessModal
        open={Boolean(signedModalItem)}
        submission={signedModalItem}
        onClose={() => setSignedModalItem(null)}
        onSwitchToWarga={
          user.isDemo
            ? () => {
                setSignedModalItem(null);
                onSwitchDemoRole?.('warga');
              }
            : null
        }
      />

      <DownloadSuccessModal
        open={Boolean(reportModalFile)}
        fileName={reportModalFile}
        variant="report"
        onClose={() => setReportModalFile(null)}
      />
    </div>
  );
}
