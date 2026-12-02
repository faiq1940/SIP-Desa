function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerDownload(filename, htmlContent) {
  try {
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Fallback ignored in restricted frames
  }
}

export function getOfficialLetterTitle(serviceId, serviceName) {
  switch (serviceId) {
    case 'LYN-01':
      return 'SURAT KETERANGAN DOMISILI';
    case 'LYN-02':
      return 'SURAT KETERANGAN TIDAK MAMPU';
    case 'LYN-03':
      return 'SURAT PENGANTAR KTP / KK';
    case 'LYN-04':
      return 'SURAT KETERANGAN USAHA';
    default:
      return (serviceName || 'SURAT KETERANGAN').toUpperCase();
  }
}

export function getOfficialLetterClosing(serviceId) {
  switch (serviceId) {
    case 'LYN-02':
      return 'Benar yang bersangkutan adalah warga Desa Sukamaju dengan kondisi ekonomi kurang mampu. Surat ini dibuat untuk dipergunakan sebagaimana mestinya.';
    case 'LYN-03':
      return 'Benar yang bersangkutan tercatat sebagai penduduk Desa Sukamaju dan mengajukan pengantar administrasi kependudukan ke kecamatan.';
    case 'LYN-04':
      return 'Benar yang bersangkutan memiliki dan menjalankan usaha mikro di wilayah Desa Sukamaju. Surat ini dibuat untuk dipergunakan sebagaimana mestinya.';
    default:
      return 'Benar yang bersangkutan berdomisili di desa kami. Surat ini dibuat untuk dipergunakan sebagaimana mestinya.';
  }
}

export function downloadOfficialLetterDocument(submission) {
  const title = getOfficialLetterTitle(submission.serviceId, submission.serviceName);
  const closing = getOfficialLetterClosing(submission.serviceId);
  const slug = (submission.id || 'surat').toLowerCase();

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} - ${escapeHtml(submission.id)}</title>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; background: #EBEBD8; margin: 0; padding: 32px; color: #434E33; }
    .sheet { max-width: 720px; margin: 0 auto; background: #FFFEFB; border: 1px solid #99A487; border-radius: 10px; padding: 48px 56px; }
    .kop { text-align: center; border-bottom: 2px solid #434E33; padding-bottom: 14px; margin-bottom: 24px; }
    .kop h4 { margin: 0; font-size: 13px; letter-spacing: 0.08em; }
    .kop h2 { margin: 4px 0; font-size: 20px; }
    .kop p { margin: 0; font-size: 12px; color: #6B7757; }
    .judul { text-align: center; margin-bottom: 24px; }
    .judul h3 { margin: 0 0 4px; font-size: 16px; text-decoration: underline; }
    .judul span { font-size: 13px; color: #6B7757; }
    .table { width: 100%; border-collapse: collapse; margin: 18px 0; }
    .table td { padding: 5px 4px; font-size: 14px; vertical-align: top; }
    .table td:first-child { width: 130px; }
    .sign { display: flex; justify-content: flex-end; margin-top: 36px; }
    .sign-box { width: 250px; text-align: center; font-size: 13px; }
    .esign { margin-top: 12px; padding: 14px; border: 1.5px solid #5F6F47; background: #F3F5EC; border-radius: 10px; font-size: 12px; }
    .actions { max-width: 720px; margin: 0 auto 16px; display: flex; justify-content: flex-end; }
    .print-btn { background: #5F6F47; color: #fff; border: 0; border-radius: 8px; padding: 10px 16px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .actions { display: none; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="actions"><button class="print-btn" onclick="window.print()">Cetak / Simpan sebagai PDF</button></div>
  <div class="sheet">
    <div class="kop">
      <h4>PEMERINTAH KABUPATEN CONTOH</h4>
      <h2>DESA SUKAMAJU</h2>
      <p>Jl. Raya Desa No. 1, Kecamatan Sukamaju</p>
    </div>
    <div class="judul">
      <h3>${escapeHtml(title)}</h3>
      <span>Nomor: ${escapeHtml(submission.letterNumber || '470/012/XI/2026')}</span>
    </div>
    <p>Yang bertanda tangan di bawah ini, Kepala Desa Sukamaju, menerangkan bahwa:</p>
    <table class="table">
      <tr><td>Nama</td><td>: <strong>${escapeHtml(submission.applicantName)}</strong></td></tr>
      <tr><td>NIK</td><td>: <strong>${escapeHtml(submission.nik)}</strong></td></tr>
      <tr><td>Alamat</td><td>: <strong>${escapeHtml(submission.alamat)}</strong></td></tr>
      <tr><td>Keperluan</td><td>: <strong>${escapeHtml(submission.keperluan)}</strong></td></tr>
    </table>
    <p>${escapeHtml(closing)}</p>
    <div class="sign">
      <div class="sign-box">
        <div>Sukamaju, ${escapeHtml(submission.dateLabel || '30 November 2026')}<br/>Kepala Desa Sukamaju</div>
        <div class="esign">
          <strong>TERVERIFIKASI E-SIGN</strong><br/>
          ${escapeHtml(submission.signedBy || 'H. Hendra Wijaya')}<br/>
          Kode: ${escapeHtml(submission.esignCode || `ESIGN-SKM-${submission.id}`)}
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  triggerDownload(`surat_${slug}.html`, html);
}

export function downloadMonthlyReportDocument(chartData, summary) {
  const rows = chartData
    .map(
      (d) =>
        `<tr><td>${escapeHtml(d.label)}</td><td>${d.okt}</td><td>${d.nov}</td><td>${d.nov - d.okt >= 0 ? `+${d.nov - d.okt}` : d.nov - d.okt}</td></tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan Pelayanan Desa November 2026</title>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; background: #EBEBD8; margin: 0; padding: 32px; color: #434E33; }
    .sheet { max-width: 760px; margin: 0 auto; background: #FFFFFF; border: 1px solid #99A487; border-radius: 12px; padding: 40px; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .sub { color: #6B7757; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { border-bottom: 1px solid #E3EAD6; padding: 12px 10px; text-align: left; font-size: 14px; }
    th { background: #F7F7EE; color: #6B7757; font-size: 12px; text-transform: uppercase; }
    .summary { background: #F3F5EC; border: 1px solid #99A487; border-radius: 10px; padding: 14px 18px; font-size: 14px; }
    .actions { max-width: 760px; margin: 0 auto 16px; display: flex; justify-content: flex-end; }
    .print-btn { background: #5F6F47; color: #fff; border: 0; border-radius: 8px; padding: 10px 16px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .actions { display: none; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="actions"><button class="print-btn" onclick="window.print()">Cetak / Simpan Laporan PDF</button></div>
  <div class="sheet">
    <h1>Laporan Pelayanan Administrasi Desa Sukamaju</h1>
    <div class="sub">Perbandingan Jumlah Surat per Kategori · Oktober vs November 2026</div>
    <table>
      <thead><tr><th>Kategori Layanan</th><th>Oktober 2026</th><th>November 2026</th><th>Selisih</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="summary">${escapeHtml(summary)}</div>
  </div>
</body>
</html>`;

  triggerDownload('laporan_pelayanan_nov_2026.html', html);
}
