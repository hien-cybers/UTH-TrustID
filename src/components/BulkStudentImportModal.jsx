// src/components/BulkStudentImportModal.jsx
// Nhập danh sách sinh viên hàng loạt từ Excel/CSV (500–1.000 dòng/lô) + Kiểm tra hợp lệ Client-side + Dựng Merkle Tầng 1 trên Worker Thread

import React, { useState, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  GitBranch,
  Layers
} from 'lucide-react';
import { smartFetch } from '../utils/backendUrl';

const CHUNK_SIZE = 500;
const EMAIL_REGEX = /^[^\s@]+@ut\.edu\.vn$/i;

const TEMPLATE_ROWS = [
  {
    studentId: '2251120101',
    fullName: 'Nguyễn Minh Khôi',
    major: 'An toàn Thông tin',
    faculty: 'Công nghệ Thông tin',
    email: '2251120101@ut.edu.vn',
    courseCodes: 'IT402.N01,CT101'
  },
  {
    studentId: '2251120102',
    fullName: 'Lê Thảo Vy',
    major: 'Khoa học Máy tính',
    faculty: 'Công nghệ Thông tin',
    email: '2251120102@ut.edu.vn',
    courseCodes: 'IT402.N01'
  },
  {
    studentId: '2251120103',
    fullName: 'Trần Quốc Hưng',
    major: 'Kỹ thuật Phần mềm',
    faculty: 'Công nghệ Thông tin',
    email: '2251120103@ut.edu.vn',
    courseCodes: 'CT101,IT308.M11'
  }
];

function normalizeHeaderKey(key) {
  const k = String(key || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (['studentid', 'mssv', 'masv', 'masosinhvien'].includes(k)) return 'studentId';
  if (['fullname', 'hoten', 'hovaten', 'name', 'tensinhvien'].includes(k)) return 'fullName';
  if (['major', 'nganh', 'chuyennganh', 'nganhhoc'].includes(k)) return 'major';
  if (['faculty', 'khoa', 'donvi'].includes(k)) return 'faculty';
  if (['email', 'mail', 'gmail'].includes(k)) return 'email';
  if (['coursecodes', 'coursecode', 'malop', 'malophocphan', 'lophocphan', 'courses'].includes(k)) return 'courseCodes';
  return key;
}

export default function BulkStudentImportModal({ isOpen, onClose, onImportCompleted }) {
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [semester, setSemester] = useState('2026-HK1');
  const [parsing, setParsing] = useState(false);
  const [validRows, setValidRows] = useState([]);
  const [errorRows, setErrorRows] = useState([]);
  const [previewTab, setPreviewTab] = useState('VALID'); // 'VALID' | 'ERRORS'

  // Trạng thái đẩy lô (Chunking)
  const [uploading, setUploading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [importSummary, setImportSummary] = useState(null);
  const [uploadError, setUploadError] = useState('');

  // Trạng thái dựng Merkle Root Tầng 1 trên Worker Thread
  const [merkleBuilding, setMerkleBuilding] = useState(false);
  const [merkleResult, setMerkleResult] = useState(null);

  if (!isOpen) return null;

  const handleDownloadTemplate = async (format = 'xlsx') => {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(TEMPLATE_ROWS, {
      header: ['studentId', 'fullName', 'major', 'faculty', 'email', 'courseCodes']
    });
    ws['!cols'] = [
      { wch: 15 },
      { wch: 24 },
      { wch: 22 },
      { wch: 22 },
      { wch: 26 },
      { wch: 22 }
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'SinhVienUTH');
    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'UTH_Mau_Nhap_Sinh_Vien.csv';
      a.click();
      URL.revokeObjectURL(url);
    } else {
      XLSX.writeFile(wb, 'UTH_Mau_Nhap_Sinh_Vien.xlsx');
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParsing(true);
    setUploadError('');
    setImportSummary(null);
    setMerkleResult(null);
    setProgressPct(0);

    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rawJson = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

      const seenIds = new Set();
      const valid = [];
      const errors = [];

      rawJson.forEach((rawObj, idx) => {
        const lineNo = idx + 2; // Dòng 1 là tiêu đề
        const norm = {};
        for (const [k, v] of Object.entries(rawObj)) {
          norm[normalizeHeaderKey(k)] = String(v ?? '').trim();
        }

        const studentId = norm.studentId || '';
        const fullName = norm.fullName || '';
        const major = norm.major || 'An toàn Thông tin';
        const faculty = norm.faculty || 'Công nghệ Thông tin';
        const email = (norm.email || (studentId ? `${studentId}@ut.edu.vn` : '')).toLowerCase();
        const courseCodes = norm.courseCodes || '';

        const reasons = [];
        if (!studentId) reasons.push('Thiếu MSSV (studentId)');
        else if (seenIds.has(studentId)) reasons.push(`Trùng MSSV ${studentId} trong file`);
        if (!fullName) reasons.push('Thiếu Họ và tên (fullName)');
        if (email && !EMAIL_REGEX.test(email)) {
          reasons.push(`Sai định dạng email trường (@ut.edu.vn): "${email}"`);
        }

        if (reasons.length > 0) {
          errors.push({ lineNo, studentId, fullName, email, reason: reasons.join('; ') });
        } else {
          seenIds.add(studentId);
          valid.push({ studentId, fullName, major, faculty, email, courseCodes });
        }
      });

      setValidRows(valid);
      setErrorRows(errors);
      setPreviewTab(errors.length > 0 && valid.length === 0 ? 'ERRORS' : 'VALID');
    } catch (err) {
      setUploadError('Không thể đọc file Excel/CSV: ' + err.message);
    } finally {
      setParsing(false);
    }
  };

  const handleStartChunkedImport = async () => {
    if (validRows.length === 0 || uploading) return;
    setUploading(true);
    setUploadError('');
    setImportSummary(null);
    setMerkleResult(null);
    setProgressPct(0);

    const totalChunks = Math.ceil(validRows.length / CHUNK_SIZE);
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalEnrollments = 0;
    const touchedCoursesSet = new Set();

    try {
      for (let i = 0; i < totalChunks; i++) {
        const chunk = validRows.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        setProgressText(`Đang gửi lô ${i + 1}/${totalChunks} (${chunk.length} sinh viên)...`);

        const res = await smartFetch('/api/admin/students/bulk-import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            students: chunk,
            semester,
            chunkIndex: i,
            totalChunks
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.error || `Lỗi ở lô ${i + 1}/${totalChunks} (HTTP ${res.status})`);
        }

        totalInserted += Number(data.inserted || 0);
        totalUpdated += Number(data.updated || 0);
        totalEnrollments += Number(data.enrollmentsAdded || 0);
        (data.touchedCourses || []).forEach((c) => touchedCoursesSet.add(c));
        setProgressPct(Math.round(((i + 1) / totalChunks) * 100));
      }

      const summary = {
        totalProcessed: validRows.length,
        inserted: totalInserted,
        updated: totalUpdated,
        enrollmentsAdded: totalEnrollments,
        touchedCourses: Array.from(touchedCoursesSet)
      };
      setImportSummary(summary);
      setProgressText('Hoàn tất nhập dữ liệu theo lô vào SQLite!');
      if (onImportCompleted) onImportCompleted(summary);
    } catch (err) {
      setUploadError(err.message || 'Lỗi trong quá trình gửi dữ liệu theo lô');
    } finally {
      setUploading(false);
    }
  };

  const handleBuildAcademicMerkleRoot = async () => {
    if (merkleBuilding) return;
    setMerkleBuilding(true);
    setUploadError('');
    setMerkleResult(null);

    try {
      const res = await smartFetch('/api/admin/merkle/build-academic-root', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ semester, includeProofs: true })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.jobId) {
        throw new Error(data?.error || 'Không thể khởi chạy Worker Thread dựng cây Merkle');
      }

      // Chờ Worker Thread hoàn tất qua polling ngắn (không chặn luồng Express/Socket.IO)
      const jobId = data.jobId;
      for (let attempt = 0; attempt < 60; attempt++) {
        await new Promise((r) => setTimeout(r, 250));
        const jr = await smartFetch(`/api/admin/merkle/job/${encodeURIComponent(jobId)}`);
        const jd = await jr.json().catch(() => ({}));
        if (jd?.job?.status === 'COMPLETED') {
          setMerkleResult(jd.job);
          break;
        }
        if (jd?.job?.status === 'FAILED') {
          throw new Error(jd.job.error || 'Worker dựng cây Merkle thất bại');
        }
      }
    } catch (err) {
      setUploadError(err.message || 'Lỗi dựng cây Merkle Tầng 1');
    } finally {
      setMerkleBuilding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Nhập danh sách sinh viên hàng loạt từ Excel/CSV"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5 text-[#0F172A]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 text-[#2563EB] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold m-0 text-[#0F172A]">
                Nhập Sinh Viên Hàng Loạt (Excel / CSV) &amp; Merkle Tầng 1
              </h2>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Chia lô tự động {CHUNK_SIZE} dòng/request • Upsert an toàn theo MSSV • Dựng Merkle Root học vụ trên Worker Thread riêng.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Template & File Upload */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          <div className="md:col-span-5 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Bước 1 • File mẫu chuẩn
              </div>
              <p className="text-xs text-slate-600 m-0 leading-relaxed">
                Cột cố định: <code className="font-mono text-[#2563EB]">studentId, fullName, major, faculty, email, courseCodes</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="flex-1 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 text-xs font-semibold text-[#1E3A5F] cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Tải mẫu .xlsx</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="flex-1 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 text-xs font-semibold text-[#1E3A5F] cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tải mẫu .csv</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-7 p-4 rounded-xl bg-blue-50/50 border-2 border-dashed border-blue-200 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Bước 2 • Chọn file Excel / CSV từ Phòng Đào tạo
              </div>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                aria-label="Học kỳ"
                className="w-28 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-semibold text-slate-700"
                placeholder="2026-HK1"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={parsing || uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold border-none cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
              >
                {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{parsing ? 'Đang kiểm tra dữ liệu...' : 'Chọn file .xlsx / .csv'}</span>
              </button>
              <span className="text-xs text-slate-600 truncate">
                {fileName || 'Chưa chọn tệp nào'}
              </span>
            </div>
          </div>
        </div>

        {/* Validation Preview Summary */}
        {(validRows.length > 0 || errorRows.length > 0) && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500">Tổng dòng đọc được</div>
                <div className="text-xl font-bold font-mono text-[#0F172A]">
                  {(validRows.length + errorRows.length).toLocaleString('vi-VN')}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Dòng hợp lệ (Sẵn sàng nhập)
                </div>
                <div className="text-xl font-bold font-mono text-emerald-800">
                  {validRows.length.toLocaleString('vi-VN')}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-[11px] font-semibold text-rose-700 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Dòng lỗi (Đã lọc bỏ)
                </div>
                <div className="text-xl font-bold font-mono text-rose-800">
                  {errorRows.length.toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewTab('VALID')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  previewTab === 'VALID'
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                Xem dòng hợp lệ ({validRows.length})
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('ERRORS')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  previewTab === 'ERRORS'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                Xem dòng lỗi ({errorRows.length})
              </button>
            </div>

            <div className="max-h-52 overflow-auto rounded-xl border border-slate-200">
              {previewTab === 'VALID' ? (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8FAFC] sticky top-0 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-2.5">MSSV</th>
                      <th className="p-2.5">Họ và tên</th>
                      <th className="p-2.5">Ngành</th>
                      <th className="p-2.5">Email (@ut.edu.vn)</th>
                      <th className="p-2.5">Lớp học phần</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {validRows.slice(0, 50).map((r) => (
                      <tr key={r.studentId} className="hover:bg-slate-50">
                        <td className="p-2.5 font-mono font-semibold">{r.studentId}</td>
                        <td className="p-2.5 font-medium">{r.fullName}</td>
                        <td className="p-2.5 text-slate-600">{r.major}</td>
                        <td className="p-2.5 font-mono text-slate-600">{r.email}</td>
                        <td className="p-2.5 font-mono text-[#2563EB]">{r.courseCodes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-rose-50 sticky top-0 border-b border-rose-200 text-rose-800">
                    <tr>
                      <th className="p-2.5">Dòng</th>
                      <th className="p-2.5">MSSV</th>
                      <th className="p-2.5">Họ và tên</th>
                      <th className="p-2.5">Chi tiết lỗi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-100">
                    {errorRows.slice(0, 100).map((er, idx) => (
                      <tr key={`${er.lineNo}_${idx}`}>
                        <td className="p-2.5 font-mono font-bold text-rose-700">#{er.lineNo}</td>
                        <td className="p-2.5 font-mono">{er.studentId || '—'}</td>
                        <td className="p-2.5">{er.fullName || '—'}</td>
                        <td className="p-2.5 text-rose-700 font-medium">{er.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Progress Bar */}
        {(uploading || progressPct > 0) && (
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700">{progressText}</span>
              <span className="font-mono text-[#2563EB]">{progressPct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-[#2563EB] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {uploadError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {uploadError}
          </div>
        )}

        {/* Import Summary + Tier 1 Worker Merkle Trigger */}
        {importSummary && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Nhập lô thành công: +{importSummary.inserted} mới (PENDING_ACTIVATION) • {importSummary.updated} cập nhật (giữ nguyên khóa) • +{importSummary.enrollmentsAdded} gán lớp
                </span>
              </div>
              <button
                type="button"
                disabled={merkleBuilding}
                onClick={handleBuildAcademicMerkleRoot}
                className="px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold border-none cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {merkleBuilding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitBranch className="w-3.5 h-3.5" />}
                <span>{merkleBuilding ? 'Worker Thread đang dựng cây...' : 'Dựng Merkle Root Tầng 1 (Worker Thread)'}</span>
              </button>
            </div>

            {merkleResult && (
              <div className="p-3 rounded-lg bg-white border border-emerald-200 text-xs space-y-1">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Đã dựng &amp; lưu Merkle Root Tầng 1 (Danh sách học vụ) trong {merkleResult.buildMs} ms</span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 break-all">
                  Root: <strong>{merkleResult.rootHash}</strong> • Quy mô: {merkleResult.totalStudents} SV • Độ sâu: {merkleResult.proofDepth}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border-none cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={validRows.length === 0 || uploading}
            onClick={handleStartChunkedImport}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold border-none cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>
              {uploading
                ? `Đang nhập (${progressPct}%)...`
                : `Xác nhận nhập ${validRows.length.toLocaleString('vi-VN')} sinh viên hợp lệ`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
