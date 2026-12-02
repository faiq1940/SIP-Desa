import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLenis } from '../context/useLenis';
import {
  AlertIcon,
  CheckIcon,
  DownloadIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';
import './ModalOverlay.css';

export function ModalShell({
  open,
  onClose,
  size = 'sm',
  centered = false,
  children,
}) {
  const { lockScroll, unlockScroll } = useLenis();

  useEffect(() => {
    if (!open) return undefined;
    lockScroll('modal');
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      unlockScroll('modal');
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose, lockScroll, unlockScroll]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
        >
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0, scale: 0.94, y: 14, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.95, y: 10, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className={`modal-card lg-glass-strong modal-card--${size} ${centered ? 'modal-card--centered' : ''}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SubmissionSentModal({
  open,
  onClose,
  submissionId,
  onViewStatus,
  onSwitchToPetugas,
}) {
  return (
    <ModalShell open={open} onClose={onClose} size="sm" centered>
      <div className="modal-icon-circle modal-icon-circle--sage">
        <CheckIcon size={26} />
      </div>
      <h3 className="modal-title">Pengajuan Terkirim</h3>
      <p className="modal-desc">
        Nomor registrasi <strong>{submissionId || 'REG-2026-004'}</strong>. Petugas
        akan memeriksa berkas Anda dalam 1–2 hari kerja. Kami akan memberi tahu jika
        ada yang perlu diperbaiki.
      </p>
      <div className="modal-actions-col">
        <button type="button" className="btn btn-primary btn-block" onClick={onViewStatus}>
          Lihat Status Pengajuan
        </button>
        {onSwitchToPetugas && (
          <button
            type="button"
            className="btn btn-outline btn-block"
            onClick={onSwitchToPetugas}
          >
            Lanjut sebagai Petugas (demo)
          </button>
        )}
      </div>
    </ModalShell>
  );
}

export function DownloadSuccessModal({ open, onClose, variant = 'letter', fileName }) {
  const isReport = variant === 'report';
  return (
    <ModalShell open={open} onClose={onClose} size="sm" centered>
      <div className="modal-icon-circle modal-icon-circle--sage">
        <DownloadIcon size={24} />
      </div>
      <h3 className="modal-title">
        {isReport ? 'Laporan Berhasil Diekspor' : 'Surat Siap Diunduh'}
      </h3>
      <p className="modal-desc">
        {isReport
          ? `${fileName || 'laporan_pelayanan_nov_2026.html'} telah disimpan ke perangkat Anda. Buka file untuk mencetak atau simpan sebagai PDF.`
          : `${fileName || 'Surat'} telah disimpan ke perangkat Anda. Periksa folder Unduhan untuk mencetak atau simpan sebagai PDF.`}
      </p>
      <div className="modal-actions-col">
        <button type="button" className="btn btn-primary btn-block" onClick={onClose}>
          Selesai
        </button>
      </div>
    </ModalShell>
  );
}

export function ReturnedSuccessModal({
  open,
  onClose,
  submissionId,
  onSwitchToWarga,
}) {
  return (
    <ModalShell open={open} onClose={onClose} size="sm" centered>
      <div className="modal-icon-circle modal-icon-circle--warning">
        <AlertIcon size={26} />
      </div>
      <h3 className="modal-title">Berkas Dikembalikan</h3>
      <p className="modal-desc">
        <strong>{submissionId}</strong> dikembalikan ke pemohon beserta catatan
        perbaikan. Warga akan menerima notifikasi untuk mengunggah ulang berkas.
      </p>
      <div className="modal-actions-col">
        <button type="button" className="btn btn-primary btn-block" onClick={onClose}>
          Kembali ke Antrean
        </button>
        {onSwitchToWarga && (
          <button
            type="button"
            className="btn btn-outline btn-block"
            onClick={onSwitchToWarga}
          >
            Lihat Status sebagai Warga
          </button>
        )}
      </div>
    </ModalShell>
  );
}

export function ConfirmSignModal({
  open,
  onClose,
  submission,
  onConfirm,
  loading,
}) {
  return (
    <ModalShell open={open} onClose={onClose} size="sm">
      <h3 className="modal-title">Sahkan surat ini?</h3>
      <p className="modal-desc">
        {submission?.serviceName || 'Surat Keterangan'} a.n.{' '}
        <strong>{submission?.applicantName || "Fa'iq Damar"}</strong> akan
        ditandatangani secara digital (E-Sign). Tindakan ini tidak dapat dibatalkan.
      </p>
      <div className="modal-actions-row">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onClose}
          disabled={loading}
        >
          Batal
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? 'Mengesahkan...' : 'Ya, Sahkan'}
        </button>
      </div>
    </ModalShell>
  );
}

export function SignedSuccessModal({
  open,
  onClose,
  submission,
  onSwitchToWarga,
}) {
  return (
    <ModalShell open={open} onClose={onClose} size="sm" centered>
      <div className="modal-icon-circle modal-icon-circle--sage">
        <CheckIcon size={26} />
      </div>
      <h3 className="modal-title">Surat Berhasil Disahkan</h3>
      <p className="modal-desc">
        {submission?.serviceName || 'Surat'} a.n.{' '}
        <strong>{submission?.applicantName}</strong> telah ditandatangani secara
        digital. Warga dapat mengunduhnya dari halaman riwayat.
      </p>
      <div className="modal-actions-col">
        {onSwitchToWarga && (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={onSwitchToWarga}
          >
            Lihat Status sebagai Warga
          </button>
        )}
        <button type="button" className="btn btn-outline btn-block" onClick={onClose}>
          Kembali ke Dashboard
        </button>
      </div>
    </ModalShell>
  );
}

function ReuploadFileModalInner({
  onClose,
  submission,
  onSubmitFile,
  loading,
}) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const targetKey = submission?.revisionTargetKey || 'Scan KK';

  const handleFilePick = (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Ukuran berkas melebihi 2 MB.');
      return;
    }
    setErrorMsg('');
    setSelectedFile({
      fileName: file.name,
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      type: file.type || 'application/pdf',
      rawFile: file,
    });
  };

  const handleSubmit = () => {
    const fileToSend = selectedFile || {
      fileName: 'kk_faiq_revisi.pdf',
      size: '540 KB',
      type: 'application/pdf',
    };
    onSubmitFile(fileToSend);
  };

  return (
    <>
      <h3 className="modal-title">Unggah Ulang {targetKey}</h3>
      <div className="alert-box alert-box--warning">
        Catatan petugas: {submission?.note || 'Scan KK buram, harap unggah ulang'}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        style={{ display: 'none' }}
        onChange={(e) => handleFilePick(e.target.files?.[0])}
      />

      <div
        role="button"
        tabIndex={0}
        className={`reupload-dropzone ${dragging ? 'reupload-dropzone--active' : ''}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFilePick(e.dataTransfer.files?.[0]);
        }}
      >
        <UploadIcon size={20} color="#5F6F47" />
        <div className="reupload-dropzone-title">
          {selectedFile
            ? `Berkas siap: ${selectedFile.fileName} (${selectedFile.size})`
            : 'Seret berkas ke sini atau klik untuk memilih'}
        </div>
        <div className="reupload-dropzone-sub">
          PDF / JPG, maks. 2 MB. Pastikan seluruh teks terbaca jelas.
        </div>
      </div>

      {errorMsg && (
        <div className="alert-box alert-box--warning" style={{ marginTop: -4 }}>
          {errorMsg}
        </div>
      )}

      <div className="modal-actions-row">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onClose}
          disabled={loading}
        >
          Batal
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? 'Mengirim...' : 'Kirim Ulang'}
        </button>
      </div>
    </>
  );
}

export function ReuploadFileModal({
  open,
  onClose,
  submission,
  onSubmitFile,
  loading,
}) {
  return (
    <ModalShell open={open} onClose={onClose} size="md">
      {open && (
        <ReuploadFileModalInner
          key={submission?.id || 'reupload'}
          onClose={onClose}
          submission={submission}
          onSubmitFile={onSubmitFile}
          loading={loading}
        />
      )}
    </ModalShell>
  );
}

function EditRequirementsModalInner({ onClose, service, onSave, loading }) {
  const [items, setItems] = useState(() =>
    (service?.requirements || []).map((r) => ({ ...r })),
  );
  const [addingNew, setAddingNew] = useState(false);
  const [newLabel, setNewLabel] = useState('');

  const toggleRequired = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, required: !item.required } : item,
      ),
    );
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    setItems((prev) => [
      ...prev,
      { id: `req-${Date.now()}`, label: trimmed, required: true },
    ]);
    setNewLabel('');
    setAddingNew(false);
  };

  return (
    <>
      <h3 className="modal-title">Edit Syarat · {service?.shortName || service?.name}</h3>
      <div className="alert-box alert-box--info">
        Perubahan berlaku untuk pengajuan baru. Pengajuan yang sedang diproses tidak
        terpengaruh.
      </div>

      <div className="syarat-list">
        {items.map((item) => (
          <div key={item.id} className="syarat-row">
            <span className="syarat-row-label">{item.label}</span>
            <div className="syarat-row-actions">
              <button
                type="button"
                className={`syarat-tag-btn ${item.required ? '' : 'syarat-tag-btn--optional'}`}
                onClick={() => toggleRequired(item.id)}
                title="Klik untuk ubah Wajib / Opsional"
              >
                {item.required ? 'Wajib' : 'Opsional'}
              </button>
              {items.length > 1 && (
                <button
                  type="button"
                  className="syarat-delete-btn"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Hapus ${item.label}`}
                >
                  <TrashIcon size={15} />
                </button>
              )}
            </div>
          </div>
        ))}

        {addingNew ? (
          <form className="syarat-add-inline" onSubmit={handleAddItem}>
            <input
              type="text"
              className="syarat-add-input"
              placeholder="Contoh: Surat Keterangan Sehat"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              autoFocus
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Tambah
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setAddingNew(false);
                setNewLabel('');
              }}
            >
              Batal
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="syarat-add-dashed"
            onClick={() => setAddingNew(true)}
          >
            + Tambah syarat baru
          </button>
        )}
      </div>

      <div className="modal-actions-row">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onClose}
          disabled={loading}
        >
          Batal
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onSave(items)}
          disabled={loading || items.length === 0}
        >
          {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </>
  );
}

export function EditRequirementsModal({
  open,
  onClose,
  service,
  onSave,
  loading,
}) {
  return (
    <ModalShell open={open} onClose={onClose} size="md">
      {open && service && (
        <EditRequirementsModalInner
          key={service.id}
          onClose={onClose}
          service={service}
          onSave={onSave}
          loading={loading}
        />
      )}
    </ModalShell>
  );
}
