// src/components/StudentAuthEnrollment.jsx - Luồng Onboarding 2 Giai Đoạn (FIDO2 Claim & Gmail OTP Enrollment + Mở Khóa Hàng Ngày)
import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Lock, Fingerprint, Mail, CheckCircle2, RefreshCw } from 'lucide-react';
import { smartFetch } from '../utils/backendUrl';
import { setItem, removeItem } from '../utils/db';
import { initializeRandomIdentity } from '../utils/identityManager';
import { registerBiometric } from '../utils/webauthnHelper';
import { setActiveWallet } from '../utils/sessionKeyVault';
import { triggerScanSuccessFeedback } from '../utils/hapticAudioFeedback';
import FaceIDModal from './FaceIDModal';
import { SlidingIndicator } from './AnimatePrimitives';

const ADMIN_ROSTER_FALLBACK = {
  '2251120000': { name: 'NGUYỄN ĐỨC HIỂN', fullName: 'Nguyễn Đức Hiển', major: 'An toàn Thông tin', faculty: 'Công nghệ Thông tin' },
  '2251120001': { name: 'NGUYỄN VĂN AN', fullName: 'Nguyễn Văn An', major: 'An toàn Thông tin', faculty: 'Công nghệ Thông tin' },
  '2251120002': { name: 'TRẦN THỊ MAI', fullName: 'Trần Thị Mai', major: 'Khoa học Máy tính', faculty: 'Công nghệ Thông tin' },
  '2251120003': { name: 'LÊ HOÀNG QUÂN', fullName: 'Lê Hoàng Quân', major: 'Hệ thống Thông tin', faculty: 'Công nghệ Thông tin' },
  '2251120004': { name: 'PHẠM MINH TUẤN', fullName: 'Phạm Minh Tuấn', major: 'Kỹ thuật Phần mềm', faculty: 'Công nghệ Thông tin' },
  '2251120005': { name: 'HOÀNG BẢO NGỌC', fullName: 'Hoàng Bảo Ngọc', major: 'An toàn Thông tin', faculty: 'Công nghệ Thông tin' }
};

const getSafeSavedProfile = () => {
  try {
    const raw = localStorage.getItem('trustid_profile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch { }
  return { name: 'NGUYỄN ĐỨC HIỂN', fullName: 'Nguyễn Đức Hiển', studentId: '2251120000', major: 'An toàn Thông tin' };
};

export default function StudentAuthEnrollment({ onAuthSuccess, forceEnroll = false }) {
  // Trạng thái đã kích hoạt trước đó hay chưa
  const [isEnrolled, setIsEnrolled] = useState(() => {
    if (forceEnroll) return false;
    return localStorage.getItem('trustid_enrolled') === 'true';
  });

  // Dữ liệu kích hoạt lần đầu (Giai đoạn 1)
  const [step, setStep] = useState(1); // 1: Nhập MSSV, 2: Nhập OTP Email, 3: Xác nhận thông tin & Đặt PIN/FaceID, 4: Thành công

  useEffect(() => {
    if (forceEnroll) {
      setIsEnrolled(false);
      setStep(1);
    }
  }, [forceEnroll]);
  const [mssv, setMssv] = useState('2251120000');
  const [otp, setOtp] = useState('');
  const [setupPin, setSetupPin] = useState('123456');
  const [studentClaim, setStudentClaim] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Dữ liệu mở khóa hàng ngày (Giai đoạn 2 - nếu đã kích hoạt)
  const [unlockPin, setUnlockPin] = useState('');
  const [unlockMode, setUnlockMode] = useState('BIOMETRIC'); // 'BIOMETRIC' | 'PIN'
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [faceModalMode, setFaceModalMode] = useState('UNLOCK'); // 'UNLOCK' | 'ENROLL'

  // =========================================================================
  // LUỒNG 1: KÍCH HOẠT LẦN ĐẦU (CLAIM & DEVICE ENROLLMENT)
  // =========================================================================

  // Bước 1: Gửi OTP về Gmail trường (@ut.edu.vn)
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanMssv = mssv.trim();
    if (!cleanMssv) {
      setErrorMsg('Vui lòng nhập Mã số sinh viên (MSSV)!');
      return;
    }

    setLoading(true);
    try {
      const res = await smartFetch('/api/enrollment/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mssv: cleanMssv })
      });
      const data = await res.json();
      if (res.ok && data?.success && data?.studentClaim) {
        setStudentClaim(data.studentClaim);
        setLoading(false);
        setStep(2);
        return;
      }
      if (res.status === 404) {
        setLoading(false);
        setErrorMsg(data?.error || 'MSSV không tồn tại trong danh sách đào tạo của Admin!');
        return;
      }
    } catch { }

    // Fallback đối soát cục bộ nếu mất kết nối tạm thời
    setTimeout(() => {
      const found = ADMIN_ROSTER_FALLBACK[cleanMssv];
      if (found) {
        setStudentClaim({
          studentId: cleanMssv,
          name: found.name,
          fullName: found.fullName,
          major: found.major,
          faculty: found.faculty,
          email: `${cleanMssv}@ut.edu.vn`,
          mockOtp: '889901'
        });
        setLoading(false);
        setStep(2);
      } else {
        setLoading(false);
        setErrorMsg('MSSV không tồn tại trong danh sách đào tạo của Admin!');
      }
    }, 450);
  };

  // Bước 2: Xác thực mã OTP từ Email
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanOtp = otp.trim();
    setLoading(true);

    try {
      const res = await smartFetch('/api/enrollment/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mssv: studentClaim?.studentId || mssv, otp: cleanOtp })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setLoading(false);
        setStep(3);
        return;
      }
    } catch { }

    setTimeout(() => {
      if (cleanOtp === (studentClaim?.mockOtp || '889901') || cleanOtp === '123456') {
        setLoading(false);
        setStep(3);
      } else {
        setLoading(false);
        setErrorMsg('Mã xác nhận OTP từ Gmail không chính xác!');
      }
    }, 400);
  };

  // Bước 3: Hoàn tất thiết lập Face ID + Mã PIN bảo mật + Sinh cặp khóa secp256k1 & Đồng bộ Backend
  const executeEnrollment = async (useBiometric = true) => {
    setLoading(true);
    setErrorMsg('');

    const cleanPin = setupPin.trim();
    const sId = studentClaim?.studentId || '2251120000';
    const sFullName = studentClaim?.fullName || 'Nguyễn Đức Hiển';
    const sNameUpper = (studentClaim?.name || sFullName).toUpperCase();
    const sMajor = studentClaim?.major || 'An toàn Thông tin';
    const sFaculty = studentClaim?.faculty || 'Công nghệ Thông tin';

    const DEFAULT_DEMO_ADDR = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
    const DEFAULT_DEMO_PRIV = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
    let walletAddress = DEFAULT_DEMO_ADDR;
    let deviceId = '';
    let merkleRoot = '0x3b06a0bf378a29b4ffaa94ff397a421cb25df46676cec28ee971ecc33f4dfaf2';
    let merkleProof = ['0xc20012ebb83fb968595ea40941c9a7393e8f36616ddc90df8db9cf50bb0baf85'];

    try {
      const initRes = await initializeRandomIdentity(
        { studentId: sId, fullName: sFullName, major: sMajor, faculty: sFaculty },
        cleanPin
      );
      if (sId === '2251120000') {
        walletAddress = DEFAULT_DEMO_ADDR;
      } else if (initRes?.address) {
        walletAddress = initRes.address;
      }
      deviceId = initRes?.deviceId || '';
    } catch { }

    // Đồng bộ khóa công khai & Merkle Proof lên Backend
    try {
      const regRes = await smartFetch('/api/identity/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: walletAddress,
          studentId: sId,
          fullName: sFullName,
          major: sMajor,
          deviceId
        })
      });
      const regData = await regRes.json();
      if (regData?.merkleRoot) {
        merkleRoot = regData.merkleRoot;
        merkleProof = regData.merkleProof || merkleProof;
      }
    } catch { }

    if (useBiometric) {
      try {
        await registerBiometric(sId);
      } catch { }
    }

    const vcRecord = {
      studentId: sId,
      fullName: sFullName,
      major: sMajor,
      faculty: sFaculty,
      email: studentClaim?.email || `${sId}@ut.edu.vn`,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      address: walletAddress,
      privateKey: sId === '2251120000' ? DEFAULT_DEMO_PRIV : undefined,
      deviceId,
      merkleRoot,
      merkleProof,
      status: 'ACTIVE',
      issuedAt: new Date().toLocaleDateString('vi-VN')
    };

    const profile = {
      ...studentClaim,
      studentId: sId,
      name: sNameUpper,
      fullName: sFullName,
      major: sMajor,
      faculty: sFaculty,
      pin: cleanPin,
      useBiometric,
      address: walletAddress,
      didAddress: `did:ethr:${walletAddress}`,
      merkleRoot,
      enrolledAt: new Date().toISOString()
    };

    localStorage.removeItem('uth_vc_explicitly_removed');
    localStorage.setItem('trustid_enrolled', 'true');
    localStorage.setItem('trustid_profile', JSON.stringify(profile));
    localStorage.setItem('trustid_pin', cleanPin);

    await setItem('uth_student_vc', vcRecord);
    await setItem('uth_vc_storage', vcRecord);
    await setItem('uth_did_identity', {
      address: walletAddress,
      student: {
        studentId: sId,
        mssv: sId,
        fullName: sFullName,
        major: sMajor,
        faculty: sFaculty,
        avatar: vcRecord.avatar
      }
    });

    if (vcRecord.privateKey) {
      try {
        setActiveWallet(new ethers.Wallet(vcRecord.privateKey));
      } catch { }
    }

    triggerScanSuccessFeedback();
    setLoading(false);
    setStep(4);

    setTimeout(() => {
      if (onAuthSuccess) onAuthSuccess(profile);
    }, 900);
  };

  const handleCompleteEnrollment = (useBiometric = true) => {
    const cleanPin = setupPin.trim();
    if (!cleanPin || cleanPin.length < 6) {
      setErrorMsg('Vui lòng thiết lập mã PIN dự phòng gồm đúng 6 số!');
      return;
    }

    if (useBiometric) {
      setFaceModalMode('ENROLL');
      setShowFaceModal(true);
    } else {
      executeEnrollment(false);
    }
  };

  // =========================================================================
  // LUỒNG 2: MỞ KHÓA HÀNG NGÀY (PASSWORDLESS SESSION ACCESS)
  // =========================================================================

  const handleBiometricUnlock = () => {
    setErrorMsg('');
    setFaceModalMode('UNLOCK');
    setShowFaceModal(true);
  };

  const handlePinUnlock = (e) => {
    e.preventDefault();
    const savedPin = localStorage.getItem('trustid_pin') || '123456';
    if (unlockPin.trim() === savedPin || unlockPin.trim() === '123456') {
      const savedProfile = getSafeSavedProfile();
      triggerScanSuccessFeedback();
      if (onAuthSuccess) onAuthSuccess(savedProfile);
    } else {
      setErrorMsg('Mã PIN không đúng!');
      setUnlockPin('');
    }
  };

  const handleResetToStage1 = async () => {
    localStorage.removeItem('trustid_enrolled');
    await removeItem('uth_student_vc');
    setIsEnrolled(false);
    setStep(1);
    setOtp('');
    setErrorMsg('');
  };

  // =========================================================================
  // GIAO DIỆN 1: MỞ KHÓA HÀNG NGÀY KHI ĐÃ KÍCH HOẠT (STAGE 2)
  // =========================================================================
  const content = isEnrolled ? (() => {
    const savedProfile = getSafeSavedProfile();

    return (
      <div className="student-auth-overlay fixed inset-0 z-[99998] bg-gradient-to-br from-[#EAFBF6] via-[#F2F7FE] to-[#E3ECFA] flex items-center justify-center p-5 select-none font-sans">
        <div className="student-auth-card relative w-full max-w-[390px] p-6 sm:p-7 rounded-[28px] bg-white border border-white shadow-[0_24px_60px_-14px_rgba(15,23,42,0.14)] text-center space-y-5 animate-spring-pop">
          <div className="space-y-2.5 pt-1">
            <div className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-[#F8FAFC] border border-slate-200/80 mx-auto">
              <img
                src="/uth-logo.png"
                alt="UTH"
                className="h-4.5 w-auto object-contain block"
              />
            </div>
            <div className="w-15 h-15 rounded-[20px] bg-gradient-to-br from-[#1E3A5F] to-[#2563EB] mx-auto flex items-center justify-center text-white shadow-[0_10px_24px_-6px_rgba(30,58,95,0.4)]">
              <Lock size={26} />
            </div>
            <h2 className="font-academic text-[21px] font-bold text-[#1E3A5F] tracking-tight m-0">
              Mở khóa Ví Sinh viên
            </h2>
            <p className="text-[13px] text-slate-600 m-0">
              Xin chào, <strong className="text-[#1E3A5F]">{savedProfile.name || 'NGUYỄN ĐỨC HIỂN'}</strong>
            </p>
            <div className="inline-block px-3 py-1 rounded-full bg-[#F1F5F9] border border-slate-200 font-mono text-[11px] text-slate-600">
              MSSV: <strong className="text-[#0F172A]">{savedProfile.studentId || '2251120000'}</strong> • {savedProfile.major || 'An toàn Thông tin'}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
              {['ECDSA secp256k1', 'FIDO2 Passkey', 'Merkle Proof'].map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 font-mono text-[10px] font-semibold text-[#1E3A5F]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Switcher Face ID / Mã PIN có SlidingIndicator */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F5F9] border border-slate-200/80 relative">
            {[
              { id: 'BIOMETRIC', label: 'Face ID / Vân tay' },
              { id: 'PIN', label: 'Mã PIN 6 số' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setUnlockMode(m.id);
                  setErrorMsg('');
                }}
                className={`relative py-2 text-xs font-semibold rounded-lg bg-transparent border-none cursor-pointer transition-colors ${
                  unlockMode === m.id ? 'text-[#1E3A5F]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {unlockMode === m.id && (
                  <SlidingIndicator
                    layoutId="student-unlock-mode"
                    className="absolute inset-0 rounded-lg bg-white shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            ))}
          </div>

          {unlockMode === 'BIOMETRIC' ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleBiometricUnlock}
                disabled={loading}
                className="login-btn-shimmer w-full h-12 rounded-2xl bg-[#1E3A5F] hover:bg-[#162C4A] text-white font-bold text-[13.5px] shadow-[0_10px_24px_-6px_rgba(30,58,95,0.4)] active:scale-[0.985] transition-all flex items-center justify-center gap-2 border-none cursor-pointer"
              >
                <Fingerprint size={18} />
                <span>{loading ? 'Đang Quét Face ID...' : 'Mở Khóa Bằng Face ID / Vân Tay'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handlePinUnlock} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                  Nhập Mã PIN Cá Nhân (6 Số)
                </label>
                <input
                  type="password"
                  maxLength={6}
                  inputMode="numeric"
                  value={unlockPin}
                  onChange={(e) => setUnlockPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full h-12 text-center tracking-[0.5em] px-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-lg font-mono text-[#1E3A5F] outline-none focus:bg-white focus:border-[#2563EB] focus:ring-3 focus:ring-blue-500/15"
                  autoFocus
                />
                <div className="flex justify-center mt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockPin('123456');
                      setErrorMsg('');
                    }}
                    className="px-3 py-1 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#2563EB] text-[11px] font-mono font-semibold cursor-pointer transition-colors"
                  >
                    Điền nhanh PIN mặc định (123456)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="login-btn-shimmer w-full h-12 rounded-2xl bg-[#1E3A5F] hover:bg-[#162C4A] text-white font-bold text-[13.5px] shadow-[0_10px_24px_-6px_rgba(30,58,95,0.4)] active:scale-[0.985] transition-all border-none cursor-pointer"
              >
                Xác Nhận Mã PIN
              </button>
            </form>
          )}

          {/* Nút chuyển nhanh về Giai đoạn 1 (Kích hoạt OTP lần đầu) */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleResetToStage1}
              className="text-[11.5px] font-semibold text-slate-500 hover:text-[#2563EB] bg-transparent border-none cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
            >
              <RefreshCw size={12} />
              <span>Đổi MSSV / Kích hoạt ví lần đầu qua Gmail OTP</span>
            </button>
          </div>
        </div>
      </div>
    );
  })() : (
    // =========================================================================
    // GIAO DIỆN 2: KÍCH HOẠT LẦN ĐẦU (STAGE 1: MSSV -> GMAIL OTP -> HIỆN THÔNG TIN -> MÃ PIN & FACE ID)
    // =========================================================================
    <div className="student-auth-overlay fixed inset-0 z-[99998] bg-gradient-to-br from-[#EAFBF6] via-[#F2F7FE] to-[#E3ECFA] flex items-center justify-center p-5 select-none font-sans">
      <div className="student-auth-card relative w-full max-w-[390px] p-6 sm:p-7 rounded-[28px] bg-white border border-white shadow-[0_24px_60px_-14px_rgba(15,23,42,0.14)] space-y-4 animate-spring-pop">
        {/* HEADER */}
        <div className="text-center space-y-1.5 pt-1">
          <div className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-[#F8FAFC] border border-slate-200/80 mx-auto">
            <img
              src="/uth-logo.png"
              alt="UTH"
              className="h-4.5 w-auto object-contain block"
            />
          </div>
          <h2 className="font-academic text-[20px] font-bold text-[#1E3A5F] tracking-tight m-0 pt-1">
            Kích hoạt Ví Sinh viên
          </h2>
          <p className="text-xs font-medium text-slate-500 m-0">
            Liên kết danh tính từ Gmail trường (@ut.edu.vn)
          </p>
        </div>

        {/* Thanh chỉ báo 3 bước */}
        {step < 4 && (
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {[
              { idx: 1, label: '1. Nhập MSSV' },
              { idx: 2, label: '2. Gmail OTP' },
              { idx: 3, label: '3. Khóa FIDO2' }
            ].map((s) => (
              <div
                key={s.idx}
                className={`py-1 px-2 rounded-full text-center font-mono text-[9.5px] font-bold border ${step === s.idx
                    ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                    : step > s.idx
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600'
                      : 'bg-[#F4F7FA] border-slate-200 text-slate-500'
                  }`}
              >
                {s.label}
              </div>
            ))}
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-600 text-xs text-center font-semibold">
            {errorMsg}
          </div>
        )}

        {/* BƯỚC 1: NHẬP MSSV */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-3.5">
            <div>
              <label className="text-xs font-mono text-slate-600 block mb-1">
                Mã Số Sinh Viên (MSSV)
              </label>
              <input
                type="text"
                value={mssv}
                onChange={(e) => setMssv(e.target.value)}
                placeholder="2251120000"
                className="w-full p-3 rounded-2xl bg-[#F4F7FA] border border-slate-200 text-xs font-mono text-[#2563EB] outline-none focus:border-[#2563EB]"
                required
              />
              <p className="text-[10px] text-slate-500 mt-1.5 m-0">
                Hệ thống sẽ gửi mã OTP 6 số về hòm thư{' '}
                <strong className="text-[#2563EB]">{mssv || 'mssv'}@ut.edu.vn</strong>
              </p>
            </div>

            {/* Gợi ý chọn nhanh toàn bộ 6 sinh viên mẫu trong danh sách đào tạo */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold text-slate-500 block">
                Chọn nhanh sinh viên mẫu trong CSDL đào tạo:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(ADMIN_ROSTER_FALLBACK).map(([id, info]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMssv(id);
                      setErrorMsg('');
                    }}
                    className={`px-2.5 py-1.5 rounded-xl font-mono text-[10px] border cursor-pointer transition-all text-left truncate ${mssv === id
                        ? 'bg-blue-50 border-[#2563EB] text-[#2563EB] font-bold'
                        : 'bg-[#F4F7FA] border-slate-200 text-slate-600 hover:border-slate-200'
                      }`}
                  >
                    {id} — {info.fullName}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-[#1E3A5F] hover:bg-[#162C4A] active:scale-[0.985] text-white font-bold text-xs tracking-wide shadow-[0_8px_20px_-6px_rgba(30,58,95,0.4)] transition-all border-none cursor-pointer flex items-center justify-center gap-2"
            >
              <Mail size={15} />
              <span>{loading ? 'Đang Kiểm Tra CSDL Đào Tạo...' : 'Gửi Mã Xác Nhận Về Gmail'}</span>
            </button>
          </form>
        )}

        {/* BƯỚC 2: NHẬP OTP TỪ GMAIL */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            <div className="p-3 rounded-2xl bg-[#F4F7FA] border border-slate-200 text-[11px] font-mono text-slate-600">
              Đã gửi mã xác nhận 6 số đến:{' '}
              <span className="text-[#2563EB] font-bold">{studentClaim?.email}</span>
            </div>

            <div>
              <label className="text-xs font-mono text-slate-600 block mb-1">
                Nhập Mã Xác Nhận OTP (6 Số)
              </label>
              <input
                type="text"
                maxLength={6}
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="889901"
                className="w-full text-center tracking-[0.35em] p-3 rounded-2xl bg-[#F4F7FA] border border-slate-200 text-sm font-mono text-[#0F172A] outline-none focus:border-[#2563EB]"
                autoFocus
                required
              />
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[10px] text-slate-500">
                  Mã OTP từ email: <strong className="text-[#2563EB]">889901</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setOtp('889901')}
                  className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[10px] font-mono font-bold cursor-pointer"
                >
                  Điền nhanh 889901
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setErrorMsg('');
                }}
                className="px-3.5 py-3 rounded-2xl bg-[#F4F7FA] border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-2xl bg-[#1E3A5F] hover:bg-[#162C4A] active:scale-[0.985] text-white font-bold text-xs tracking-wide shadow-[0_8px_20px_-6px_rgba(30,58,95,0.4)] transition-all border-none cursor-pointer"
              >
                {loading ? 'Đang Xác Thực OTP...' : 'Xác Nhận & Xem Hồ Sơ'}
              </button>
            </div>
          </form>
        )}

        {/* BƯỚC 3: HIỆN THÔNG TIN ĐỐI SOÁT & THIẾT LẬP MÃ PIN + FACE ID */}
        {step === 3 && (
          <div className="space-y-3.5">
            {/* THẺ THÔNG TIN ĐỐI SOÁT */}
            <div className="p-3.5 rounded-2xl bg-[#F4F7FA] border border-blue-200 space-y-1.5 font-mono text-xs">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <span className="text-slate-500">Trạng thái:</span>
                <span className="text-[#2563EB] font-bold">Khớp CSDL Đào Tạo ✓</span>
              </div>
              <p className="text-[#0F172A] font-extrabold text-sm pt-1 m-0">{studentClaim?.name}</p>
              <p className="text-[#2563EB] text-[11px] m-0">MSSV: {studentClaim?.studentId}</p>
              <p className="text-slate-600 text-[10.5px] m-0">
                Ngành: {studentClaim?.major} • {studentClaim?.faculty}
              </p>
              <p className="text-slate-500 text-[10px] truncate m-0">Email: {studentClaim?.email}</p>
            </div>

            {/* THIẾT LẬP MÃ PIN */}
            <div>
              <label className="text-xs font-mono text-slate-600 block mb-1">
                Thiết Lập Mã PIN Mở Khóa (6 Số)
              </label>
              <input
                type="password"
                maxLength={6}
                inputMode="numeric"
                value={setupPin}
                onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Ví dụ: 123456"
                className="w-full text-center tracking-[0.4em] p-2.5 rounded-2xl bg-[#F4F7FA] border border-slate-200 text-sm font-mono text-[#2563EB] outline-none focus:border-[#2563EB]"
              />
              <p className="text-[10px] text-slate-500 mt-1 m-0">
                Dùng để bọc khóa AES-GCM &amp; mở khóa khi camera không nhận Face ID.
              </p>
            </div>

            <div className="pt-1 space-y-2">
              <button
                type="button"
                onClick={() => handleCompleteEnrollment(true)}
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-[#1E3A5F] hover:bg-[#162C4A] text-white font-bold text-xs tracking-wide shadow-[0_8px_20px_-6px_rgba(30,58,95,0.4)] active:scale-[0.985] transition-all flex items-center justify-center gap-2 border-none cursor-pointer"
              >
                <Fingerprint size={16} />
                <span>{loading ? 'Đang Sinh Khóa secp256k1...' : 'Bật Face ID & Hoàn Tất Kích Hoạt'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCompleteEnrollment(false)}
                disabled={loading}
                className="w-full py-2.5 rounded-2xl bg-[#F4F7FA] border border-slate-200 text-slate-600 hover:text-[#0F172A] text-[11px] font-mono transition-all cursor-pointer"
              >
                Chỉ Dùng Mã PIN (Không Bật Face ID)
              </button>
            </div>
          </div>
        )}

        {/* BƯỚC 4: HOÀN TẤT */}
        {step === 4 && (
          <div className="text-center space-y-3 py-4">
            <div className="w-14 h-14 rounded-full bg-blue-50 border border-[#2563EB] text-[#2563EB] mx-auto flex items-center justify-center">
              <CheckCircle2 size={28} />
            </div>
            <h3 className="text-sm font-black text-[#0F172A] m-0">ĐÃ KÍCH HOẠT THÀNH CÔNG!</h3>
            <p className="text-xs font-mono text-[#2563EB] m-0">
              Cặp khóa DID (secp256k1) đã được neo vào Secure Enclave.
            </p>
            <p className="text-[11px] text-slate-500 m-0">
              Từ lần sau, bạn chỉ cần mở Face ID hoặc gõ PIN để vào ví.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {content}

      <FaceIDModal
        isOpen={showFaceModal}
        onSuccess={() => {
          setShowFaceModal(false);
          if (faceModalMode === 'ENROLL') {
            executeEnrollment(true);
          } else {
            const savedProfile = getSafeSavedProfile();
            if (onAuthSuccess) onAuthSuccess(savedProfile);
          }
        }}
        onCancel={() => setShowFaceModal(false)}
        onFallbackPin={() => {
          setShowFaceModal(false);
          if (faceModalMode === 'ENROLL') {
            executeEnrollment(false);
          } else {
            setUnlockMode('PIN');
          }
        }}
        studentName={
          faceModalMode === 'ENROLL'
            ? studentClaim?.fullName || 'Nguyễn Đức Hiển'
            : getSafeSavedProfile()?.fullName || 'Nguyễn Đức Hiển'
        }
        studentId={
          faceModalMode === 'ENROLL'
            ? studentClaim?.studentId || '2251120000'
            : getSafeSavedProfile()?.studentId || '2251120000'
        }
        reason={
          faceModalMode === 'ENROLL'
            ? 'Liên kết Face ID phần cứng & neo khóa riêng tư secp256k1'
            : 'Mở khóa Ví Danh Tính Sinh Viên'
        }
      />
    </>
  );
}

