// src/components/StudentCardClean.jsx - Thẻ Sinh Viên Số 2 Mặt Lật 3D Phong Cách Fresh Blue iOS
import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { ShieldCheck, KeyRound, CheckCircle2, Copy, QrCode, Camera, RotateCw } from 'lucide-react';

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
      ? `${rawAddress.slice(0, 6)}…${rawAddress.slice(-4)}`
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
    <div className="w-full mx-auto stagger-1 card-3d-scene select-none">
      <div
        onClick={() => setIsFlipped((prev) => !prev)}
        className={`card-3d-inner cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
      >
        {/* ==================== MẶT TRƯỚC: THẺ HERO XANH HIỆN ĐẠI, THOÁNG SẠCH ==================== */}
        <div
          className="card-3d-face relative rounded-[26px] text-white overflow-hidden p-4.5"
          style={{
            contain: 'layout paint',
            background:
              'linear-gradient(135deg, var(--student-primary-light, #3B82F6) 0%, var(--student-primary, #2563EB) 100%)',
            boxShadow: '0 18px 34px -12px rgba(37, 99, 235, 0.42)'
          }}
        >
          {/* Ánh sáng mềm tinh tế ở góc trên phải */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-10 w-36 h-36 rounded-full bg-white/15 blur-xl"
          />

          {/* Hàng trên: Ảnh đại diện + Họ tên & MSSV + Nút tròn mở QR */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="relative flex-shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={
                    student.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={student.name}
                  className="w-[54px] h-[54px] rounded-full object-cover ring-2 ring-white/50 shadow-sm block bg-white/20"
                />
                {onAvatarChange && (
                  <>
                    <label
                      htmlFor="student-card-avatar-upload"
                      title="Đổi ảnh đại diện"
                      aria-label="Đổi ảnh đại diện"
                      className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-white text-[var(--student-primary,#2563EB)] shadow-sm flex items-center justify-center cursor-pointer"
                    >
                      <Camera size={12} />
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

              <div className="min-w-0">
                <p className="text-[16px] font-bold text-white m-0 truncate tracking-tight leading-snug">
                  {student.name}
                </p>
                <p className="text-[12px] text-white/85 m-0 mt-0.5 truncate font-medium">
                  MSSV {student.studentId} • {student.major}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFlipped(true);
              }}
              aria-label="Lật mặt sau xem mã QR thẻ sinh viên"
              title="Xem mã QR mặt sau"
              className="btn-press w-10 h-10 rounded-full bg-white text-[var(--student-primary,#2563EB)] border-none shadow-sm flex items-center justify-center cursor-pointer shrink-0"
            >
              <QrCode size={18} />
            </button>
          </div>

          {/* Thanh thông tin kính mờ bên dưới (đúng phong cách thanh Fri, 3 Oct • 10:30 AM • Confirmed) */}
          <div className="relative z-10 mt-4 rounded-2xl bg-white/16 backdrop-blur-xs px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-medium text-white">
            <span className="truncate">
              {student.faculty || 'Công nghệ Thông tin'}
            </span>
            <span className="text-white/50">•</span>
            <button
              type="button"
              onClick={handleCopy}
              className="bg-transparent border-none text-white/95 hover:text-white p-0 cursor-pointer font-mono text-[11px] shrink-0"
            >
              {copied ? 'Đã chép ví' : shortAddress}
            </button>
            <span className="text-white/50">•</span>
            <span className="inline-flex items-center gap-1 font-semibold text-white shrink-0">
              <CheckCircle2 size={13} className="text-emerald-200" />
              <span>{isActive ? 'Hợp lệ' : student.status}</span>
            </span>
          </div>
        </div>

        {/* ==================== MẶT SAU: QR CỔNG TRƯỜNG & THÔNG SỐ DID ==================== */}
        <div
          className="card-3d-back rounded-[26px] border border-slate-100 bg-white text-[#0F172A] shadow-[0_14px_34px_-12px_rgba(15,23,42,0.12)] overflow-hidden p-4 flex flex-col justify-between gap-3"
          style={{ contain: 'layout paint' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-[var(--student-primary,#2563EB)] flex items-center justify-center shrink-0">
                <ShieldCheck size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#0F172A] m-0 truncate">
                  Mã QR Thẻ Sinh Viên
                </p>
                <p className="text-[10.5px] font-mono text-slate-400 m-0 truncate">
                  did:web:uth.edu.vn
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFlipped(false);
              }}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10.5px] font-semibold border-none cursor-pointer inline-flex items-center gap-1 shrink-0"
            >
              <RotateCw size={11} />
              <span>Mặt trước</span>
            </button>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="p-2 rounded-2xl bg-[#F7F9FC] border border-slate-100 shrink-0">
              <QRCodeCanvas
                value={vcQrPayload}
                size={84}
                level="M"
                bgColor="#F7F9FC"
                fgColor="#0F172A"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="p-2 rounded-xl bg-[#F7F9FC] space-y-0.5">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <KeyRound size={10} /> PubKey
                  </span>
                  <span className="text-emerald-600 font-semibold">Đã xác thực</span>
                </div>
                <p className="font-mono text-[10.5px] text-[#0F172A] font-semibold truncate m-0">
                  {pubKeyFingerprint}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Hạn: <strong className="text-[#0F172A]">{student.validUntil || '2027'}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleCopyDidUri}
                  className="px-3 py-1 rounded-full bg-[var(--student-primary,#2563EB)] text-white text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer border-none"
                >
                  <Copy size={10} />
                  <span>{copiedDidUri ? 'Đã chép' : 'Chép DID'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
