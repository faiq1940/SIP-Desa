import {
  INITIAL_CHART_DATA,
  INITIAL_SERVICES,
  INITIAL_SUBMISSIONS,
} from '../data/seedData';
import { USE_MOCK_API, apiRequest } from './apiClient';

const SERVICES_KEY = 'sipdesa_services_v1';
const SUBMISSIONS_KEY = 'sipdesa_submissions_v1';

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

function formatShortDateNow() {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const now = new Date();
  return `${now.getDate()} ${months[now.getMonth()]}`;
}

function formatFullDateNow() {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const now = new Date();
  return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

export async function fetchPortalState() {
  if (!USE_MOCK_API) {
    const [servicesRes, submissionsRes, reportRes] = await Promise.all([
      apiRequest('/api/layanan'),
      apiRequest('/api/pengajuan'),
      apiRequest('/api/laporan').catch(() => ({ chart: INITIAL_CHART_DATA })),
    ]);

    return {
      services: servicesRes.data || servicesRes,
      submissions: submissionsRes.data || submissionsRes,
      chartData: reportRes.chart || reportRes.data || INITIAL_CHART_DATA,
    };
  }

  await delay(100);
  const services = readStorage(SERVICES_KEY, INITIAL_SERVICES);
  const submissions = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  return {
    services,
    submissions,
    chartData: INITIAL_CHART_DATA,
  };
}

export async function submitApplication({
  user,
  service,
  applicantName,
  nik,
  alamat,
  keperluan,
  files,
}) {
  if (!USE_MOCK_API) {
    const formData = new FormData();
    formData.append('service_id', service.id);
    formData.append('applicant_name', applicantName);
    formData.append('nik', nik);
    formData.append('alamat', alamat);
    formData.append('keperluan', keperluan);
    files.forEach((f, idx) => {
      formData.append(`files[${idx}][key]`, f.key);
      if (f.rawFile) {
        formData.append(`files[${idx}][file]`, f.rawFile);
      } else {
        formData.append(`files[${idx}][file_name]`, f.fileName);
      }
    });
    const res = await apiRequest('/api/pengajuan', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
    return res.data || res;
  }

  await delay(240);
  const existing = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  const nextNumber =
    existing.reduce((max, item) => {
      const match = item.id.match(/REG-2026-(\d+)/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 10) + 1;
  const regId = `REG-2026-${String(nextNumber).padStart(3, '0')}`;
  const docSeq = String(nextNumber + 10).padStart(3, '0');

  const created = {
    id: regId,
    userId: user.id,
    serviceId: service.id,
    serviceName: service.name,
    serviceShort: service.shortName,
    applicantName,
    nik,
    alamat,
    keperluan,
    dateLabel: formatFullDateNow(),
    shortDate: formatShortDateNow(),
    letterNumber: `${service.letterCode}/${docSeq}/XI/2026`,
    status: 'Diajukan',
    note: '',
    downloaded: false,
    files: files.map(({ rawFile: _raw, ...rest }) => rest),
  };

  const updated = [created, ...existing];
  writeStorage(SUBMISSIONS_KEY, updated);
  return created;
}

export async function reuploadRevision({ submissionId, targetKey, fileMeta }) {
  if (!USE_MOCK_API) {
    const formData = new FormData();
    formData.append('file_key', targetKey);
    if (fileMeta.rawFile) {
      formData.append('file', fileMeta.rawFile);
    } else {
      formData.append('file_name', fileMeta.fileName);
    }
    const res = await apiRequest(`/api/pengajuan/${submissionId}/revisi`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
    return res.data || res;
  }

  await delay(220);
  const existing = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  let updatedItem = null;
  const nextList = existing.map((item) => {
    if (item.id !== submissionId) return item;
    const files = (item.files || []).map((f) =>
      f.key === targetKey
        ? {
            key: targetKey,
            fileName: fileMeta.fileName,
            size: fileMeta.size,
            type: fileMeta.type,
            previewUrl: fileMeta.previewUrl,
          }
        : f,
    );
    if (!files.some((f) => f.key === targetKey)) {
      files.push({
        key: targetKey,
        fileName: fileMeta.fileName,
        size: fileMeta.size,
        type: fileMeta.type,
        previewUrl: fileMeta.previewUrl,
      });
    }
    updatedItem = {
      ...item,
      status: 'Diajukan',
      note: '',
      revisionTargetKey: null,
      files,
    };
    return updatedItem;
  });

  writeStorage(SUBMISSIONS_KEY, nextList);
  return updatedItem;
}

export async function returnSubmissionForRevision({
  submissionId,
  note,
  targetKey,
}) {
  if (!USE_MOCK_API) {
    const res = await apiRequest(`/api/pengajuan/${submissionId}/kembalikan`, {
      method: 'POST',
      body: { catatan: note, target_key: targetKey },
    });
    return res.data || res;
  }

  await delay(220);
  const existing = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  let updatedItem = null;
  const nextList = existing.map((item) => {
    if (item.id !== submissionId) return item;
    updatedItem = {
      ...item,
      status: 'Perlu Perbaikan',
      note: note.trim(),
      revisionTargetKey: targetKey || item.files?.[0]?.key || 'Berkas Persyaratan',
    };
    return updatedItem;
  });

  writeStorage(SUBMISSIONS_KEY, nextList);
  return updatedItem;
}

export async function verifySubmission({ submissionId }) {
  if (!USE_MOCK_API) {
    const res = await apiRequest(`/api/pengajuan/${submissionId}/verifikasi`, {
      method: 'POST',
    });
    return res.data || res;
  }

  await delay(220);
  const existing = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  let updatedItem = null;
  const nextList = existing.map((item) => {
    if (item.id !== submissionId) return item;
    updatedItem = {
      ...item,
      status: 'Terverifikasi',
      note: '',
    };
    return updatedItem;
  });

  writeStorage(SUBMISSIONS_KEY, nextList);
  return updatedItem;
}

export async function signSubmission({ submissionId, signerName }) {
  if (!USE_MOCK_API) {
    const res = await apiRequest(`/api/pengajuan/${submissionId}/sahkan`, {
      method: 'POST',
    });
    return res.data || res;
  }

  await delay(240);
  const existing = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  let updatedItem = null;
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes(),
  ).padStart(2, '0')} WIB`;

  const nextList = existing.map((item) => {
    if (item.id !== submissionId) return item;
    updatedItem = {
      ...item,
      status: 'Selesai',
      signedAt: `${formatFullDateNow()} · ${timeStr}`,
      signedBy: signerName || 'H. Hendra Wijaya',
      esignCode: `ESIGN-SKM-${submissionId}`,
    };
    return updatedItem;
  });

  writeStorage(SUBMISSIONS_KEY, nextList);
  return updatedItem;
}

export async function markSubmissionDownloaded(submissionId) {
  if (!USE_MOCK_API) {
    return null;
  }
  const existing = readStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  const nextList = existing.map((item) =>
    item.id === submissionId ? { ...item, downloaded: true } : item,
  );
  writeStorage(SUBMISSIONS_KEY, nextList);
  return nextList.find((i) => i.id === submissionId) || null;
}

export async function updateServiceRequirements({ serviceId, requirements, active }) {
  if (!USE_MOCK_API) {
    const res = await apiRequest(`/api/layanan/${serviceId}/syarat`, {
      method: 'PUT',
      body: { requirements, active },
    });
    return res.data || res;
  }

  await delay(200);
  const existing = readStorage(SERVICES_KEY, INITIAL_SERVICES);
  let updatedService = null;
  const nextList = existing.map((svc) => {
    if (svc.id !== serviceId) return svc;
    updatedService = {
      ...svc,
      requirements,
      active: typeof active === 'boolean' ? active : svc.active,
      updatedAt: formatShortDateNow(),
    };
    return updatedService;
  });

  writeStorage(SERVICES_KEY, nextList);
  return updatedService;
}

export function resetDemoDatabase() {
  writeStorage(SERVICES_KEY, INITIAL_SERVICES);
  writeStorage(SUBMISSIONS_KEY, INITIAL_SUBMISSIONS);
  return {
    services: INITIAL_SERVICES,
    submissions: INITIAL_SUBMISSIONS,
    chartData: INITIAL_CHART_DATA,
  };
}
