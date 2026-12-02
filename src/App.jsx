import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { LiquidToastContainer } from './components/LiquidToast';
import { MotionPageEntrance } from './components/ScrollRevealPrimitives';
import { ScrollProgressPill } from './components/ScrollProgressPill';
import { useLenis } from './context/useLenis';
import { INITIAL_CHART_DATA, INITIAL_SERVICES, INITIAL_SUBMISSIONS } from './data/seedData';
import { getStoredUser, loginDemoRole, logoutSession } from './services/authService';
import {
  fetchPortalState,
  markSubmissionDownloaded,
  returnSubmissionForRevision,
  reuploadRevision,
  signSubmission,
  submitApplication,
  updateServiceRequirements,
  verifySubmission,
} from './services/desaService';

/* ── Lazy-loaded page chunks ── */
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const WargaPortal = lazy(() =>
  import('./pages/WargaPortal').then((m) => ({ default: m.WargaPortal })),
);
const PetugasDashboard = lazy(() =>
  import('./pages/PetugasDashboard').then((m) => ({ default: m.PetugasDashboard })),
);
const KepalaDesaDashboard = lazy(() =>
  import('./pages/KepalaDesaDashboard').then((m) => ({ default: m.KepalaDesaDashboard })),
);

const SERVICE_TO_CHART_KEY = {
  'LYN-01': 'domisili',
  'LYN-02': 'sktm',
  'LYN-03': 'ktp-kk',
  'LYN-04': 'sku',
};

function inferToastTone(message = '') {
  const lower = message.toLowerCase();
  if (lower.includes('gagal') || lower.includes('error')) return 'error';
  if (
    lower.includes('melebihi') ||
    lower.includes('harap') ||
    lower.includes('mohon') ||
    lower.includes('dikembalikan') ||
    lower.includes('revisi')
  ) {
    return 'warning';
  }
  if (
    lower.includes('selamat') ||
    lower.includes('berhasil') ||
    lower.includes('diverifikasi') ||
    lower.includes('disahkan') ||
    lower.includes('dilampirkan')
  ) {
    return 'success';
  }
  return 'info';
}

export default function App() {
  const { scrollTo } = useLenis();
  const [user, setUser] = useState(() => getStoredUser());
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [submissions, setSubmissions] = useState(INITIAL_SUBMISSIONS);
  const [chartData, setChartData] = useState(INITIAL_CHART_DATA);
  const [signedThisSessionCounts, setSignedThisSessionCounts] = useState({});
  const [toasts, setToasts] = useState([]);
  const [sessionLogs, setSessionLogs] = useState([]);
  const toastTimersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (msg, options = {}) => {
      if (!msg) return;
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const tone = options.tone || inferToastTone(msg);
      const duration = options.duration || 3600;
      const title = options.title || null;

      setToasts((prev) => [...prev.slice(-3), { id, message: msg, tone, title, duration }]);

      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, duration);
      toastTimersRef.current.set(id, timer);

      if (options.recordLog !== false) {
        const now = new Date();
        const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes(),
        ).padStart(2, '0')} WIB`;
        setSessionLogs((prev) => [
          {
            id,
            tone,
            title: title || 'Pembaruan Sistem',
            message: msg,
            timeLabel,
            submissionId: options.submissionId || null,
          },
          ...prev.slice(0, 9),
        ]);
      }
    },
    [],
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    fetchPortalState()
      .then((data) => {
        if (!active) return;
        if (data.services) setServices(data.services);
        if (data.submissions) setSubmissions(data.submissions);
        if (data.chartData) setChartData(data.chartData);
      })
      .catch((err) => {
        if (!active) return;
        showToast(err?.message || 'Gagal memuat data layanan desa.', { tone: 'error' });
      });
    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleLogout = async () => {
    await logoutSession();
    setUser(null);
    scrollTo(0, { immediate: true });
    showToast('Anda telah keluar dari SIP-Desa.', {
      tone: 'info',
      title: 'Sesi Berakhir',
      recordLog: false,
    });
  };

  const handleSwitchDemoRole = async (targetRole) => {
    try {
      const nextUser = await loginDemoRole(targetRole);
      setUser(nextUser);
      scrollTo(0, { immediate: true });
      showToast(`Beralih ke akun demo ${nextUser.roleLabel}.`, {
        tone: 'info',
        title: 'Peran Demo Aktif',
      });
    } catch (err) {
      showToast(err?.message || 'Gagal beralih peran.', { tone: 'error' });
    }
  };

  const handleCreateSubmission = async (payload) => {
    const created = await submitApplication(payload);
    setSubmissions((prev) => [created, ...prev]);
    showToast(`Pengajuan ${created.id} (${created.serviceShort}) terkirim.`, {
      tone: 'success',
      title: 'Pengajuan Baru',
      submissionId: created.id,
    });
    return created;
  };

  const handleReuploadRevision = async (payload) => {
    const updated = await reuploadRevision(payload);
    if (updated) {
      setSubmissions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    }
    return updated;
  };

  const handleReturnSubmission = async (payload) => {
    const updated = await returnSubmissionForRevision(payload);
    if (updated) {
      setSubmissions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      showToast(`${updated.id} dikembalikan ke pemohon untuk revisi.`, {
        tone: 'warning',
        title: 'Revisi Berkas',
        submissionId: updated.id,
      });
    }
    return updated;
  };

  const handleVerifySubmission = async (payload) => {
    const updated = await verifySubmission(payload);
    if (updated) {
      setSubmissions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    }
    return updated;
  };

  const handleSignSubmission = async ({ submissionId, signerName, serviceId }) => {
    const updated = await signSubmission({ submissionId, signerName });
    if (updated) {
      setSubmissions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      const chartKey = SERVICE_TO_CHART_KEY[serviceId];
      if (chartKey) {
        setSignedThisSessionCounts((prev) => ({
          ...prev,
          [chartKey]: (prev[chartKey] || 0) + 1,
        }));
      }
      showToast(`${updated.id} berhasil disahkan dengan QR E-Sign.`, {
        tone: 'success',
        title: 'Pengesahan E-Sign',
        submissionId: updated.id,
      });
    }
    return updated;
  };

  const handleMarkDownloaded = async (submissionId) => {
    const updated = await markSubmissionDownloaded(submissionId);
    if (updated) {
      setSubmissions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    }
  };

  const handleUpdateRequirements = async (payload) => {
    const updated = await updateServiceRequirements(payload);
    if (updated) {
      setServices((prev) =>
        prev.map((svc) => (svc.id === updated.id ? updated : svc)),
      );
    }
    return updated;
  };

  const pageKey = !user ? 'login' : `${user.role}-${user.id}`;

  const renderPage = () => {
    if (!user) {
      return (
        <LoginPage
          onNotify={showToast}
          onAuthenticated={(loggedInUser) => {
            setUser(loggedInUser);
            scrollTo(0, { immediate: true });
            showToast(`Selamat datang, ${loggedInUser.name}!`, {
              tone: 'success',
              title: 'Berhasil Masuk',
            });
          }}
        />
      );
    }

    if (user.role === 'petugas') {
      return (
        <PetugasDashboard
          user={user}
          services={services}
          submissions={submissions}
          sessionLogs={sessionLogs}
          onReturnSubmission={handleReturnSubmission}
          onVerifySubmission={handleVerifySubmission}
          onUpdateRequirements={handleUpdateRequirements}
          onMarkDownloaded={handleMarkDownloaded}
          onLogout={handleLogout}
          onSwitchDemoRole={handleSwitchDemoRole}
          onNotify={showToast}
        />
      );
    }

    if (user.role === 'kepala_desa') {
      return (
        <KepalaDesaDashboard
          user={user}
          submissions={submissions}
          chartData={chartData}
          signedThisSessionCounts={signedThisSessionCounts}
          sessionLogs={sessionLogs}
          onSignSubmission={handleSignSubmission}
          onLogout={handleLogout}
          onSwitchDemoRole={handleSwitchDemoRole}
          onNotify={showToast}
        />
      );
    }

    return (
      <WargaPortal
        user={user}
        services={services}
        submissions={submissions}
        sessionLogs={sessionLogs}
        onCreateSubmission={handleCreateSubmission}
        onReuploadRevision={handleReuploadRevision}
        onMarkDownloaded={handleMarkDownloaded}
        onLogout={handleLogout}
        onSwitchDemoRole={handleSwitchDemoRole}
        onNotify={showToast}
      />
    );
  };

  return (
    <>
      <div className="ambient-bg no-print" aria-hidden="true">
        <span className="ambient-orb ambient-orb--olive" />
        <span className="ambient-orb ambient-orb--sage" />
        <span className="ambient-orb ambient-orb--amber" />
      </div>

      <AnimatePresence mode="wait">
        <MotionPageEntrance key={pageKey}>
          <Suspense
            fallback={
              <div className="page-suspense-wrap" role="status" aria-live="polite">
                <div className="page-suspense-card lg-glass">
                  <span className="page-suspense-dot" aria-hidden="true" />
                  <span>Memuat halaman SIP-Desa...</span>
                </div>
              </div>
            }
          >
            {renderPage()}
          </Suspense>
        </MotionPageEntrance>
      </AnimatePresence>

      <ScrollProgressPill />
      <LiquidToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
