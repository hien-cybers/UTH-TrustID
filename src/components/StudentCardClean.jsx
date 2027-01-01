// src/components/StudentCardClean.jsx - Thẻ Sinh Viên Số UTH 2 Mặt Lật 3D (Interactive 3D Flip Digital ID & W3C Verifiable Credential)
import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { ShieldCheck, KeyRound, CheckCircle2, Copy, RotateCw } from 'lucide-react';

export default function StudentCardClean({
  student = {
    name: 'NGUYỄN ĐỨC HIỂN',
    studentId: '2251120000',
    major: 'An toàn Thông tin',
    faculty: 'Công nghệ Thông tin',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
    validUntil: '2027',
    status: 'ACTIVE'
  },
  onAvatarChange
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedDidUri, setCopiedDidUri] = useState(false);

  const rawAddress = student.address || '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
  const didUri = rawAddress.startsWith('did:') ? rawAddress : `did:ethr:${rawAddress}`;

  const handleCopy = (e) => {
    if (e) e.stopPropagation();
    if (rawAddress) {
      navigator.clipboard.writeText(rawAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const handleCopyDidUri = (e) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(didUri);
    setCopiedDidUri(true);
    setTimeout(() => setCopiedDidUri(false), 1500);
  };

  const shortAddress = rawAddress
    ? rawAddress.length > 14
      ? `${rawAddress.slice(0, 6)}...${rawAddress.slice(-4)}`
      : rawAddress
    : '';

  const pubKeyFingerprint = `SHA256:${rawAddress.replace(/^0x/i, '').slice(0, 8).toUpperCase()}:${rawAddress.slice(-6).toUpperCase()}`;

  const vcQrPayload = JSON.stringify({
    v: 'W3C-VC-2.0',
    did: didUri,
    studentId: student.studentId || '2251120000',
    name: student.name || 'NGUYỄN ĐỨC HIỂN',
    faculty: student.faculty || 'Công nghệ Thông tin',
    issuer: 'did:web:uth.edu.vn',
    alg: 'ECDSA-secp256k1-FIDO2'
  });

  return (
    <div className="w-full mx-auto transition-colors duration-200 stagger-1 card-3d-scene select-none">
      <div
        onClick={() => setIsFlipped((prev) => !prev)}
        className={`card-3d-inner cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
      >
        {/* ==================== MẶT TRƯỚC: THẺ SINH VIÊN SỐ HỌC THUẬT ==================== */}
        <div
          className="card-3d-face relative rounded-[24px] border shadow-[0_14px_34px_-12px_rgba(30,58,95,0.18)] bg-white border-slate-200/90 text-[#0F172A] overflow-hidden"
          style={{ contain: 'layout paint' }}
        >
          {/* Thanh điểm nhấn học thuật 4px trên đỉnh thẻ */}
          <div className="h-[4px] w-full bg-gradient-to-r from-[#1E3A5F] via-[#2563EB] to-[#0D9488]" />

          {/* Hình nền mờ tòa nhà UTH */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-[0.06] pointer-events-none"
            style={{ backgroundImage: "url('/uth-campus-banner.jpg')" }}
          />

          <div className="relative z-10 p-4 sm:p-5">
            {/* Header Mặt Trước */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="px-2 py-1 rounded-lg bg-[#F4F7FA] border border-slate-200/80 flex items-center justify-center flex-shrink-0">
                  <img
                    src="/uth-logo.png"
                    alt="UTH"
                    className="h-4 w-auto object-contain block"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold uppercase tracking-tight text-[#1E3A5F] m-0 truncate">
                    ĐH Giao thông Vận tải TP.HCM
                  </p>
                  <p className="text-[10px] font-mono font-semibold text-slate-500 m-0 truncate">
                    W3C VERIFIABLE CREDENTIAL
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#059669] border border-emerald-200 flex items-center gap-1.5 flex-shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                {student.status === 'ACTIVE' || !student.status ? 'HỢP LỆ' : student.status}
              </span>
            </div>

            {/* Nội dung: Ảnh thẻ và thông tin */}
            <div className="flex gap-4 items-center my-4">
              <div
                className="relative flex-shrink-0 text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={
                    student.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={student.name}
                  className="w-[78px] h-[94px] rounded-2xl object-cover border-2 border-white shadow-[0_6px_16px_rgba(15,23,42,0.14)] block bg-slate-100"
                />
                {onAvatarChange && (
                  <>
                    <label
                      htmlFor="student-card-avatar-upload"
                      className="block text-[11px] font-semibold text-[#2563EB] mt-1.5 cursor-pointer hover:underline"
                    >
                      Đổi ảnh
                    </label>
                    <input
                      id="student-card-avatar-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={onAvatarChange}
                    />
                  </>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-[18px] font-bold truncate text-[#1E3A5F] m-0 tracking-tight leading-snug">
                  {student.name}
                </h3>
                <p className="text-[13px] font-mono font-bold text-[#2563EB] m-0 tabular-nums">
                  MSSV: {student.studentId}
                </p>
                <div className="pt-1.5 space-y-1 text-[12.5px] text-slate-600">
                  <p className="truncate m-0">
                    <span className="text-slate-400">Ngành:</span>{' '}
                    <b className="text-[#0F172A] font-semibold">{student.major}</b>
                  </p>
                  <p className="truncate m-0">
                    <span className="text-slate-400">Khoa:</span>{' '}
                    <b className="text-[#0F172A] font-semibold">
                      {student.faculty || 'Công nghệ Thông tin'}
                    </b>
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Mặt Trước */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-slate-600 hover:text-[#2563EB] transition-colors bg-transparent border-none p-0 cursor-pointer font-mono"
              >
                <span>{shortAddress}</span>
                <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-slate-200 text-[10.5px] font-sans font-semibold text-[#1E3A5F]">
                  {copied ? 'Đã chép' : 'Chép'}
                </span>
              </button>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-[10.5px] font-semibold">
                <RotateCw size={11} />
                <span>Lật mặt sau</span>
              </span>
            </div>
          </div>
        </div>

        {/* ==================== MẶT SAU: QR ĐỊNH DANH & CHỮ KÝ SỐ ISSUER ==================== */}
        <div
          className="card-3d-back rounded-[24px] p-4 sm:p-5 border shadow-[0_14px_34px_-12px_rgba(30,58,95,0.18)] bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF] border-[#BFDBFE] text-slate-700 overflow-hidden flex flex-col justify-between"
          style={{ contain: 'layout paint' }}
        >
          {/* Header Mặt Sau */}
          <div className="relative z-10 flex items-center justify-between pb-2.5 border-b border-blue-100 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck size={16} className="text-[#1E3A5F] flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#1E3A5F] m-0 truncate">
                  CHỨNG THỰC ĐỊNH DANH SỐ W3C
                </p>
                <p className="text-[10px] font-mono text-[#2563EB] m-0 truncate">
                  ISSUER: did:web:uth.edu.vn
                </p>
              </div>
            </div>

            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white text-[#059669] border border-emerald-200 flex-shrink-0">
              VERIFIED
            </span>
          </div>

          {/* Nội dung Mặt Sau */}
          <div className="relative z-10 flex items-center gap-3.5 my-2.5">
            <div className="flex flex-col items-center flex-shrink-0">
              <div className="p-2 rounded-2xl bg-white shadow-sm border border-blue-200">
                <QRCodeCanvas
                  value={vcQrPayload}
                  size={92}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#1E3A5F"
                />
              </div>
              <span className="text-[9.5px] font-mono font-bold text-[#1E3A5F] mt-1">
                QR CỔNG TRƯỜNG
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-white border border-blue-100 space-y-1 shadow-2xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-500 text-[10px] flex items-center gap-1">
                    <KeyRound size={11} className="text-[#2563EB]" />
                    <span>PubKey</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#059669] flex items-center gap-0.5">
                    <CheckCircle2 size={10} /> On-Chain
                  </span>
                </div>
                <p className="font-mono text-[10.5px] text-[#1E3A5F] font-bold truncate m-0">
                  {pubKeyFingerprint}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div className="p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-400 block text-[9.5px]">Thuật toán</span>
                  <strong className="text-[#0F172A] font-mono">secp256k1</strong>
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-slate-400 block text-[9.5px]">Bảo vệ khóa</span>
                  <strong className="text-[#2563EB] font-mono">FIDO2</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Mặt Sau */}
          <div className="relative z-10 pt-2.5 border-t border-blue-100 flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className="text-slate-600 truncate">
              Hạn: <strong className="text-[#1E3A5F]">{student.validUntil || '2027'}</strong> • 0x8f4e...c91a
            </span>

            <button
              type="button"
              onClick={handleCopyDidUri}
              className="px-2.5 py-1 rounded-lg bg-[#1E3A5F] hover:bg-[#162C4A] text-white text-[10.5px] font-sans font-semibold flex items-center gap-1 cursor-pointer border-none flex-shrink-0"
            >
              <Copy size={11} />
              <span>{copiedDidUri ? 'Đã chép' : 'Chép DID'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
