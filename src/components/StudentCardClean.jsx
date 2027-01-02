// src/components/StudentCardClean.jsx - Thẻ Sinh Viên Số 2 Mặt Lật 3D Cỡ Lớn, Rõ Nét (Fresh Blue iOS)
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
        {/* ==================== MẶT TRƯỚC: THẺ SINH VIÊN SỐ CỠ LỚN, RÕ RÀNG KHÔNG BỊ KHUẤT ==================== */}
        <div
          className="card-3d-face relative min-h-[228px] rounded-[26px] text-white overflow-hidden p-5 flex flex-col justify-between gap-4"
          style={{
            background:
              'linear-gradient(135deg, var(--student-primary-light, #3B82F6) 0%, var(--student-primary, #2563EB) 100%)',
            boxShadow: '0 18px 34px -12px rgba(37, 99, 235, 0.42)'
          }}
        >
          {/* Ánh sáng mềm góc trên phải */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-12 w-44 h-44 rounded-full bg-white/15 blur-xl"
          />

          {/* Hàng 1: Tiêu đề trường + Trạng thái thẻ */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80 m-0 truncate">
                ĐH Giao thông Vận tải TP.HCM
              </p>
              <p className="text-[12.5px] font-bold text-white m-0 truncate">
                Thẻ Sinh Viên Số
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/18 backdrop-blur-xs text-[11px] font-semibold text-white shrink-0">
              <CheckCircle2 size={13} className="text-emerald-200" />
              <span>{isActive ? 'Hợp lệ' : student.status}</span>
            </span>
          </div>

          {/* Hàng 2: Ảnh thẻ lớn rõ nét + Họ tên, MSSV, Ngành, Khoa */}
          <div className="relative z-10 flex items-center gap-4">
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
                className="w-[70px] h-[86px] rounded-2xl object-cover ring-2 ring-white/60 shadow-md block bg-white/20"
              />
              {onAvatarChange && (
                <>
                  <label
                    htmlFor="student-card-avatar-upload"
                    title="Đổi ảnh thẻ"
                    aria-label="Đổi ảnh thẻ"
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white text-[var(--student-primary,#2563EB)] shadow-md flex items-center justify-center cursor-pointer"
                  >
                    <Camera size={13} />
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
              <h3 className="text-[18px] font-bold text-white m-0 truncate tracking-tight leading-snug">
                {student.name}
              </h3>
              <p className="text-[13.5px] font-mono font-bold text-white/95 m-0 tabular-nums">
                MSSV: {student.studentId}
              </p>
              <p className="text-[12px] text-white/85 m-0 truncate">
                Ngành: <strong className="text-white font-semibold">{student.major}</strong>
              </p>
              <p className="text-[11.5px] text-white/80 m-0 truncate">
                Khoa {student.faculty || 'Công nghệ Thông tin'}
              </p>
            </div>
          </div>

          {/* Hàng 3: Thanh kính mờ dưới đáy (Chép ví + Nút lật xem QR) */}
          <div className="relative z-10 rounded-2xl bg-white/16 backdrop-blur-xs px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-medium text-white">
            <button
              type="button"
              onClick={handleCopy}
              className="bg-transparent border-none text-white/95 hover:text-white p-0 cursor-pointer font-mono text-[11.5px] inline-flex items-center gap-1.5 shrink-0"
            >
              <Copy size={12} />
              <span>{copied ? 'Đã chép ví!' : shortAddress}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFlipped(true);
              }}
              className="btn-press px-3 py-1 rounded-full bg-white text-[var(--student-primary,#2563EB)] border-none text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
            >
              <QrCode size={13} />
              <span>Xem QR thẻ</span>
            </button>
          </div>
        </div>

        {/* ==================== MẶT SAU: QR CỔNG TRƯỜNG CỠ LỚN, RÕ RÀNG KHÔNG TRÀN ==================== */}
        <div
          className="card-3d-back min-h-[228px] rounded-[26px] border border-slate-100 bg-white text-[#0F172A] shadow-[0_14px_34px_-12px_rgba(15,23,42,0.12)] overflow-hidden p-5 flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-[var(--student-primary,#2563EB)] flex items-center justify-center shrink-0">
                <ShieldCheck size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#0F172A] m-0 truncate">
                  Mã QR Định Danh Cổng Trường
                </p>
                <p className="text-[11px] font-mono text-slate-400 m-0 truncate">
                  did:web:uth.edu.vn • W3C VC
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFlipped(false);
              }}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1 shrink-0"
            >
              <RotateCw size={11} />
              <span>Mặt trước</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-2xl bg-[#F7F9FC] border border-slate-100 shrink-0">
              <QRCodeCanvas
                value={vcQrPayload}
                size={104}
                level="M"
                bgColor="#F7F9FC"
                fgColor="#0F172A"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="p-2.5 rounded-xl bg-[#F7F9FC] space-y-1">
                <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <KeyRound size={11} /> PubKey
                  </span>
                  <span className="text-emerald-600 font-semibold">Đã xác thực</span>
                </div>
                <p className="font-mono text-[11px] text-[#0F172A] font-semibold truncate m-0">
                  {pubKeyFingerprint}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">
                  Hạn: <strong className="text-[#0F172A]">{student.validUntil || '2027'}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[var(--student-primary,#2563EB)] font-mono text-[10.5px] font-semibold">
                  FIDO2
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyDidUri}
                className="btn-press w-full py-2 px-3 rounded-xl bg-[var(--student-primary,#2563EB)] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-none"
              >
                <Copy size={12} />
                <span>{copiedDidUri ? 'Đã chép mã DID!' : 'Sao chép mã DID'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
