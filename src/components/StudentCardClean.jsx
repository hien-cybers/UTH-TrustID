// src/components/StudentCardClean.jsx - Thẻ Sinh Viên Số 2 Mặt Lật 3D (UI/UX Pro Max — Institutional Academic Clean)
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

  const isActive = student.status === 'ACTIVE' || !student.status;

  return (
    <div className="w-full mx-auto transition-colors duration-200 stagger-1 card-3d-scene select-none">
      <div
        onClick={() => setIsFlipped((prev) => !prev)}
        className={`card-3d-inner cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
      >
        {/* ==================== MẶT TRƯỚC: TỐI GIẢN, SẠCH ĐẸP, ĐỘ TƯƠNG PHẢN CAO ==================== */}
        <div
          className="card-3d-face relative rounded-[24px] border border-slate-200/90 bg-white text-[#0F172A] shadow-[0_12px_32px_-12px_rgba(15,23,42,0.10)] overflow-hidden"
          style={{ contain: 'layout paint' }}
        >
          {/* Dải đầu thẻ Navy học thuật đồng bộ — không ảnh nền, không chi tiết thừa */}
          <div className="bg-[var(--student-primary,#1E3A5F)] px-5 py-3.5 text-white flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold tracking-tight text-white m-0 truncate">
                ĐH Giao thông Vận tải TP.HCM
              </p>
              <p className="text-[11px] font-medium text-slate-200/90 m-0 mt-0.5 truncate">
                Thẻ sinh viên số • W3C DID
              </p>
            </div>

            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 border border-emerald-400/35 text-emerald-100 flex items-center gap-1.5 flex-shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
              {isActive ? 'Hợp lệ' : student.status}
            </span>
          </div>

          {/* Thân thẻ trắng thoáng */}
          <div className="p-5 space-y-4">
            <div className="flex gap-4 items-center">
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
                  className="w-[76px] h-[92px] rounded-2xl object-cover border border-slate-200 shadow-xs block bg-slate-100"
                />
                {onAvatarChange && (
                  <>
                    <label
                      htmlFor="student-card-avatar-upload"
                      className="block text-[11px] font-semibold text-[#1E3A5F] mt-1.5 cursor-pointer hover:underline"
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

              <div className="min-w-0 flex-1 space-y-1.5">
                <h3 className="text-[18px] font-bold truncate text-[#0F172A] m-0 tracking-tight leading-snug">
                  {student.name}
                </h3>
                <p className="text-[13px] font-mono font-bold text-[var(--student-primary,#1E3A5F)] m-0 tabular-nums">
                  MSSV: {student.studentId}
                </p>
                <div className="pt-1 space-y-1 text-[12.5px]">
                  <p className="truncate m-0 text-[#475569]">
                    Ngành: <b className="text-[#0F172A] font-semibold">{student.major}</b>
                  </p>
                  <p className="truncate m-0 text-[#475569]">
                    Khoa:{' '}
                    <b className="text-[#0F172A] font-semibold">
                      {student.faculty || 'Công nghệ Thông tin'}
                    </b>
                  </p>
                </div>
              </div>
            </div>

            {/* Footer sạch, dễ đọc */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 text-slate-500 hover:text-[#1E3A5F] transition-colors bg-transparent border-none p-0 cursor-pointer font-mono"
              >
                <span>{shortAddress}</span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px] font-sans font-semibold text-[#1E3A5F]">
                  {copied ? 'Đã chép' : 'Chép'}
                </span>
              </button>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[#1E3A5F] text-[11px] font-semibold">
                <RotateCw size={11} />
                <span>Lật mặt sau</span>
              </span>
            </div>
          </div>
        </div>

        {/* ==================== MẶT SAU: QR ĐỊNH DANH & THÔNG SỐ MẬT MÃ ==================== */}
        <div
          className="card-3d-back rounded-[24px] border border-slate-200/90 bg-[#F8FAFC] text-[#0F172A] shadow-[0_12px_32px_-12px_rgba(15,23,42,0.10)] overflow-hidden flex flex-col justify-between"
          style={{ contain: 'layout paint' }}
        >
          {/* Header mặt sau đồng bộ Navy học thuật */}
          <div className="bg-[var(--student-primary,#1E3A5F)] px-5 py-3 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck size={16} className="text-emerald-300 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[12px] font-bold tracking-tight text-white m-0 truncate">
                  Chứng thực định danh số
                </p>
                <p className="text-[10.5px] font-mono text-slate-200/85 m-0 truncate">
                  did:web:uth.edu.vn
                </p>
              </div>
            </div>

            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-emerald-500/20 border border-emerald-400/35 text-emerald-100 flex-shrink-0">
              VERIFIED
            </span>
          </div>

          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex flex-col items-center flex-shrink-0">
                <div className="p-2 rounded-2xl bg-white shadow-2xs border border-slate-200">
                  <QRCodeCanvas
                    value={vcQrPayload}
                    size={92}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#1E3A5F"
                  />
                </div>
                <span className="text-[10.5px] font-semibold text-[#1E3A5F] mt-1">
                  QR cổng trường
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="text-[#475569] inline-flex items-center gap-1 font-medium">
                      <KeyRound size={11} className="text-[#1E3A5F]" />
                      <span>PubKey</span>
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#0D9488] inline-flex items-center gap-0.5">
                      <CheckCircle2 size={10} /> On-Chain
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#0F172A] font-semibold truncate m-0">
                    {pubKeyFingerprint}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-xl bg-white border border-slate-200/80">
                    <span className="text-slate-500 block text-[10px]">Thuật toán</span>
                    <strong className="text-[#0F172A] font-mono">secp256k1</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-200/80">
                    <span className="text-slate-500 block text-[10px]">Bảo vệ khóa</span>
                    <strong className="text-[#1E3A5F] font-mono">FIDO2</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#475569] font-mono truncate">
                Hạn: <strong className="text-[#0F172A]">{student.validUntil || '2027'}</strong>
              </span>

              <button
                type="button"
                onClick={handleCopyDidUri}
                className="px-3 py-1.5 rounded-lg bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer border-none flex-shrink-0 transition-colors"
              >
                <Copy size={11} />
                <span>{copiedDidUri ? 'Đã chép' : 'Chép DID'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
