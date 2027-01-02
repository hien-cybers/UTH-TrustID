import React, { useState, useEffect } from 'react';
import { IS_DEMO_MODE } from '../config/demoMode';
import { motion, useReducedMotion } from 'motion/react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Mail,
  Lock,
  Shield,
  Eye,
  EyeOff,
  KeyRound,
  QrCode,
  ScanFace,
  Check,
  ShieldAlert,
  Headphones,
  X,
  Loader2,
  MapPin,
  ArrowRight
} from 'lucide-react';
import { SlidingIndicator, Tilt3DCard, AnimatedModal } from './AnimatePrimitives';

const FEATURE_CHECKS = [
  'Định danh số chuẩn W3C DID',
  'Điểm danh QR 35s & GPS 35m',
  'Lưu vết toàn vẹn Merkle Tree'
];

export default function PortalLoginScreen({
  loginForm,
  setLoginForm,
  authError,
  setAuthError,
  loginLoading,
  handleLogin,
  handleQuickSwitchAccount
}) {
  const [selectedRole, setSelectedRole] = useState('FACULTY'); // 'FACULTY' | 'ADMIN'
  const [showPassword, setShowPassword] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [notice, setNotice] = useState('');
  const [localError, setLocalError] = useState('');
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrSessionPayload, setQrSessionPayload] = useState('');
  const [showSupportModal, setShowSupportModal] = useState(false);
  const reduceMotion = useReducedMotion();

  const floatIn = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14, scale: 0.97 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }
        };

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const roleEmail = selectedRole === 'ADMIN' ? 'admin@ut.edu.vn' : 'giangvien@ut.edu.vn';
  const rolePlaceholder = selectedRole === 'ADMIN' ? 'admin@ut.edu.vn' : 'tengv@ut.edu.vn';

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    setLocalError('');
    if (authError) setAuthError('');
    const targetMail = role === 'ADMIN' ? 'admin@ut.edu.vn' : 'giangvien@ut.edu.vn';
    const shouldReplaceEmail =
      !loginForm.email ||
      loginForm.email === 'giangvien@ut.edu.vn' ||
      loginForm.email === 'admin@ut.edu.vn' ||
      loginForm.email === 'giangvien@uth.edu.vn' ||
      loginForm.email === 'admin@uth.edu.vn';
    setLoginForm({
      ...loginForm,
      email: shouldReplaceEmail ? targetMail : loginForm.email,
      password: loginForm.password || (IS_DEMO_MODE ? 'Admin@2026' : '')
    });
  };

  const handleSendOtp = () => {
    if (otpCooldown > 0) return;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpCooldown(60);
    setLocalError('');
    setNotice(`Mã OTP thử nghiệm đã gửi: ${code} (có hiệu lực 60 giây).`);
  };

  const handlePasskeyLogin = () => {
    if (passkeyLoading || loginLoading) return;
    setLocalError('');
    if (authError) setAuthError('');
    setPasskeyLoading(true);
    setNotice('Đang xác thực Passkey / Face ID trên thiết bị...');
    setTimeout(async () => {
      try {
        await handleQuickSwitchAccount(roleEmail);
      } finally {
        setPasskeyLoading(false);
      }
    }, 450);
  };

  const handleOpenQrLogin = () => {
    const nonce = Math.random().toString(36).slice(2, 10).toUpperCase();
    setQrSessionPayload(`UTH_PORTAL_LOGIN:${selectedRole}:${nonce}`);
    setShowQrModal(true);
  };

  const handleConfirmQrDemo = async () => {
    setShowQrModal(false);
    setPasskeyLoading(true);
    try {
      await handleQuickSwitchAccount(roleEmail);
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!loginForm.email.trim()) {
      setLocalError('Vui lòng nhập email công vụ UTH.');
      return;
    }
    if (!loginForm.password) {
      setLocalError('Vui lòng nhập mật khẩu hoặc mã PIN.');
      return;
    }
    if (generatedOtp && otpInput.trim() && otpInput.trim() !== generatedOtp) {
      setLocalError('Mã xác thực OTP không khớp. Vui lòng kiểm tra lại hoặc bấm Gửi mã.');
      return;
    }
    handleLogin(e);
  };

  const displayError = localError || authError;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#EEF4FA] text-[#0F172A] font-sans flex flex-col antialiased">
      {/* Ảnh nền Trường ĐH Giao thông Vận tải TP.HCM (UTH) toàn màn hình — GPU composited mượt mà */}
      <img
        src="/uth-campus-banner.jpg"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover object-[center_42%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-br from-white/76 via-[#F2F7FE]/70 to-[#E5EEFB]/76"
      />

      {/* Header Tối Giản Rộng Rãi */}
      <header className="relative z-20 w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 pt-7 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/92 border border-white shadow-[0_6px_20px_rgba(15,23,42,0.06)]">
          <img
            src="/uth-logo.png"
            alt="UTH - University of Transport Ho Chi Minh City"
            className="h-9 sm:h-11 w-auto object-contain block"
          />
        </div>
        <span className="hidden sm:inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/92 border border-white text-[#1E3A5F] text-[14px] font-semibold shadow-[0_6px_20px_rgba(15,23,42,0.06)]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] uth-status-dot" />
          <span>Học kỳ I • 2026–2027 • Khoa Công nghệ Thông tin</span>
        </span>
      </header>

      {/* Main 2-Column Split Grid Lớn & Cân Xứng */}
      <main className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-14 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 xl:gap-16">
        {/* Cột Trái (7 cột): Ảnh Giảng đường UTH lớn + 4 Thẻ Kính Mờ Nổi */}
        <motion.div {...floatIn(0.04)} className="lg:col-span-7 flex items-center justify-center">
          <div className="relative w-full max-w-[840px] sm:pl-7 sm:pb-7">
            {/* Framed Classroom Photo with subtle 3D tilt */}
            <Tilt3DCard
              maxTilt={3}
              perspective={1200}
              glareColor="rgba(255, 255, 255, 0.24)"
              className="rounded-[32px] bg-white/95 p-3.5 sm:p-4 border border-white shadow-[0_28px_70px_-20px_rgba(15,23,42,0.18)]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-slate-100">
                <img
                  src="/uth-classroom-hero.jpg"
                  alt="Lớp học thông minh UTH-TrustID điểm danh bằng mã QR 35 giây"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0F172A]/28 via-transparent to-transparent"
                />
              </div>
            </Tilt3DCard>

            {/* Floating Badge 1: Top-Left — FIDO2 Passkey */}
            <motion.div
              {...floatIn(0.16)}
              className="hidden sm:flex items-center gap-3.5 absolute top-8 -left-1 lg:-left-5 z-30 px-5 py-3.5 rounded-2xl bg-white/96 border border-white shadow-[0_18px_44px_-10px_rgba(15,23,42,0.18)]"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <ScanFace className="w-6 h-6" />
              </div>
              <div className="leading-tight">
                <div className="text-[15px] font-bold text-[#0F172A]">FIDO2 Passkey</div>
                <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#059669] text-xs font-semibold">
                  <span>Đã xác thực</span>
                </div>
              </div>
            </motion.div>

            {/* Floating Badge 2: Top-Right — GPS Geofence */}
            <motion.div
              {...floatIn(0.22)}
              className="hidden sm:inline-flex items-center gap-2 absolute top-8 right-8 z-30 px-4 py-2.5 rounded-xl bg-white/95 border border-white text-[#0F172A] text-[14px] font-semibold shadow-[0_14px_32px_-8px_rgba(15,23,42,0.15)]"
            >
              <MapPin className="w-4 h-4 text-[#2563EB]" />
              <span>GPS Geofence ≤ 35m</span>
            </motion.div>

            {/* Floating Badge 3: Bottom-Left — Checklist Card */}
            <motion.div
              {...floatIn(0.28)}
              className="hidden sm:block absolute -bottom-1 left-0 lg:-left-5 z-30 px-6 py-5 rounded-2xl bg-white/96 border border-white shadow-[0_22px_50px_-12px_rgba(15,23,42,0.19)] space-y-2.5"
            >
              {FEATURE_CHECKS.map((text) => (
                <div
                  key={text}
                  className="flex items-center gap-3 text-[14.5px] font-medium text-[#1E293B]"
                >
                  <Check className="w-4.5 h-4.5 text-[#2563EB] shrink-0 stroke-[2.5]" />
                  <span>{text}</span>
                </div>
              ))}
            </motion.div>

            {/* Floating Badge 4: Bottom-Right — Live Presence Pill */}
            <motion.div
              {...floatIn(0.34)}
              className="hidden sm:inline-flex items-center gap-2.5 absolute bottom-14 right-8 z-30 px-5 py-2.5 rounded-full bg-white/96 border border-white text-[#0F172A] text-[14.5px] font-semibold shadow-[0_16px_36px_-8px_rgba(15,23,42,0.18)]"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] uth-status-dot" />
              <span>Hiện diện: 48/50 sinh viên</span>
            </motion.div>

            {/* Compact Mobile Badges (displayed below photo on <640px) */}
            <div className="grid grid-cols-2 gap-2.5 mt-4 sm:hidden">
              <div className="px-3.5 py-2.5 rounded-xl bg-white/90 border border-white shadow-xs flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <ScanFace className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span>FIDO2 Passkey</span>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-white/90 border border-white shadow-xs flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
                <span>48/50 sinh viên</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Cột Phải (5 cột): Thẻ Đăng Nhập Lớn & Sang Trọng */}
        <motion.div {...floatIn(0.1)} className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="w-full max-w-[560px] rounded-[36px] bg-white border border-white ring-1 ring-slate-200/60 shadow-[0_32px_84px_-16px_rgba(15,23,42,0.14)] p-8 sm:p-11 lg:p-12">
            {/* Title & Subtitle */}
            <div className="text-center mb-7 space-y-1.5">
              <h1 className="font-academic text-[28px] sm:text-[32px] font-bold text-[#1E3A5F] tracking-tight m-0 leading-tight">
                Đăng nhập UTH-TrustID
              </h1>
              <p className="text-[14.5px] text-slate-500 m-0">
                Cổng học vụ &amp; điểm danh số Trường ĐH GTVT TP.HCM
              </p>
            </div>

            {/* Segmented Role Switcher */}
            <div className="grid grid-cols-2 p-1.5 rounded-2xl bg-[#F1F5F9] mb-6 relative">
              {[
                { id: 'FACULTY', label: 'Giảng viên' },
                { id: 'ADMIN', label: 'Quản trị viên' }
              ].map((role) => {
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleSelectRole(role.id)}
                    className={`relative py-3 text-[15.5px] font-semibold rounded-xl bg-transparent border-none cursor-pointer transition-colors ${
                      active ? 'text-[#1E3A5F]' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {active && (
                      <SlidingIndicator
                        layoutId="login-role-pill"
                        className="absolute inset-0 rounded-xl bg-white shadow-[0_3px_10px_rgba(15,23,42,0.08)]"
                      />
                    )}
                    <span className="relative z-10">{role.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 2 Passwordless Pill Buttons */}
            <div className="grid grid-cols-2 gap-3.5 mb-6">
              <button
                type="button"
                onClick={handlePasskeyLogin}
                disabled={passkeyLoading || loginLoading}
                className="h-[52px] px-4 rounded-full bg-white hover:bg-[#F8FAFC] hover:-translate-y-0.5 border border-slate-200 hover:border-blue-300 text-[#0F172A] text-[14.5px] sm:text-[15px] font-semibold cursor-pointer inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.985] disabled:opacity-60 shadow-[0_2px_8px_rgba(15,23,42,0.04)]"
              >
                {passkeyLoading ? (
                  <Loader2 className="w-4.5 h-4.5 text-[#2563EB] animate-spin" />
                ) : (
                  <KeyRound className="w-4.5 h-4.5 text-[#2563EB]" />
                )}
                <span>Passkey / Face ID</span>
              </button>

              <button
                type="button"
                onClick={handleOpenQrLogin}
                disabled={passkeyLoading || loginLoading}
                className="h-[52px] px-4 rounded-full bg-white hover:bg-[#F8FAFC] hover:-translate-y-0.5 border border-slate-200 hover:border-blue-300 text-[#0F172A] text-[14.5px] sm:text-[15px] font-semibold cursor-pointer inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.985] disabled:opacity-60 shadow-[0_2px_8px_rgba(15,23,42,0.04)]"
              >
                <QrCode className="w-4.5 h-4.5 text-[#1E3A5F]" />
                <span>Quét QR App</span>
              </button>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-6">
              <div className="w-full border-t border-slate-200" />
              <span className="absolute px-4 bg-white text-[13.5px] font-medium text-slate-500">
                Hoặc đăng nhập bằng email trường
              </span>
            </div>

            {/* Alerts */}
            {displayError && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-[13.5px] font-medium flex items-start gap-2.5">
                <ShieldAlert className="w-4.5 h-4.5 shrink-0 mt-0.5 text-rose-500" />
                <span>{displayError}</span>
              </div>
            )}

            {notice && !displayError && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-blue-50 border border-blue-200 text-[#1E3A8A] text-[13.5px] flex items-start justify-between gap-2.5">
                <div className="space-y-1">
                  <span>{notice}</span>
                  {generatedOtp && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setOtpInput(generatedOtp)}
                        className="text-xs font-bold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer p-0"
                      >
                        Điền nhanh mã {generatedOtp}
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setNotice('')}
                  className="text-[#2563EB] hover:text-blue-900 bg-transparent border-none cursor-pointer p-0.5 shrink-0"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Điền nhanh tài khoản mẫu 1 chạm cho Giảng viên / Quản trị viên */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-xs">
                <span className="text-slate-500 font-medium truncate">
                  Tài khoản mẫu ({selectedRole === 'ADMIN' ? 'Quản trị' : 'Giảng viên'}):
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLoginForm({
                      email: roleEmail,
                      password: 'Admin@2026'
                    });
                    setLocalError('');
                    if (authError) setAuthError('');
                  }}
                  className="font-semibold text-[#2563EB] hover:text-blue-800 bg-transparent border-none cursor-pointer p-0 shrink-0"
                >
                  Điền nhanh 1 chạm
                </button>
              </div>

              {/* Email Input */}
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="email"
                  name="email"
                  aria-label="Email công vụ UTH"
                  spellCheck={false}
                  autoComplete="username"
                  value={loginForm.email}
                  onChange={(e) => {
                    setLoginForm({ ...loginForm, email: e.target.value });
                    if (localError) setLocalError('');
                    if (authError) setAuthError('');
                  }}
                  placeholder={rolePlaceholder}
                  className="w-full h-[54px] pl-12 pr-4 rounded-2xl bg-[#F8FAFC] focus:bg-white border border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/12 text-[15.5px] text-[#0F172A] placeholder-slate-400 outline-none transition-all"
                  required
                />
              </div>

              {/* Password / PIN Input */}
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  aria-label="Mật khẩu hoặc Mã PIN"
                  autoComplete="current-password"
                  value={loginForm.password}
                  onChange={(e) => {
                    setLoginForm({ ...loginForm, password: e.target.value });
                    if (localError) setLocalError('');
                    if (authError) setAuthError('');
                  }}
                  placeholder="Mật khẩu / Mã PIN"
                  className="w-full h-[54px] pl-12 pr-12 rounded-2xl bg-[#F8FAFC] focus:bg-white border border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/12 text-[15.5px] text-[#0F172A] placeholder-slate-400 outline-none transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 bg-transparent border-none cursor-pointer p-1"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? (
                    <Eye className="w-5 h-5" />
                  ) : (
                    <EyeOff className="w-5 h-5" />
                  )}
                </button>
              </div>

              {/* OTP Row */}
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-8 relative">
                  <Shield className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    name="otp"
                    aria-label="Mã xác thực OTP 6 số"
                    spellCheck={false}
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (localError) setLocalError('');
                    }}
                    placeholder="Mã xác thực OTP"
                    className="w-full h-[54px] pl-12 pr-4 rounded-2xl bg-[#F8FAFC] focus:bg-white border border-slate-200 hover:border-slate-300 focus:border-[#2563EB] focus:ring-4 focus:ring-blue-500/12 text-[15.5px] text-[#0F172A] placeholder-slate-400 outline-none transition-all tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpCooldown > 0}
                  className="col-span-4 h-[54px] rounded-2xl bg-[#EEF4FF] hover:bg-[#DFEAFE] disabled:bg-slate-100 text-[#1E3A5F] disabled:text-slate-400 border border-[#DCE7FE] text-[15px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  {otpCooldown > 0 ? `${otpCooldown}s` : 'Gửi mã'}
                </button>
              </div>

              {/* Primary Submit Button */}
              <button
                type="submit"
                disabled={loginLoading || passkeyLoading}
                className="group w-full h-[56px] mt-3 rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E3A5F] to-[#0F172A] hover:brightness-110 text-white font-bold text-[16px] border-none shadow-[0_14px_30px_-8px_rgba(15,23,42,0.45)] cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.985] disabled:opacity-70 inline-flex items-center justify-center gap-2"
              >
                {loginLoading && <Loader2 className="w-4.5 h-4.5 animate-spin" />}
                <span>{loginLoading ? 'Đang xác thực...' : 'Đăng nhập'}</span>
                {!loginLoading && (
                  <ArrowRight className="w-4.5 h-4.5 transition-transform duration-200 group-hover:translate-x-1" />
                )}
              </button>
            </form>

            {/* Footer Note */}
            <div className="mt-6 text-center space-y-2.5">
              <p className="text-[13px] text-slate-400 m-0">
                Bảo vệ bởi chuẩn W3C DID, FIDO2 &amp; Secure Enclave
              </p>
              <p className="text-[14.5px] text-slate-600 m-0">
                Cần hỗ trợ truy cập?{' '}
                <button
                  type="button"
                  onClick={() => setShowSupportModal(true)}
                  className="font-semibold text-[#1E3A5F] hover:text-[#2563EB] underline underline-offset-2 bg-transparent border-none cursor-pointer p-0"
                >
                  Liên hệ Phòng CNTT
                </button>
              </p>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Modal: Quét QR App Đăng Nhập */}
      <AnimatedModal
        open={showQrModal}
        onClose={() => setShowQrModal(false)}
        maxWidthClass="max-w-sm"
      >
        <div className="w-full rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 text-center">
          <div className="flex items-start justify-between gap-3 text-left">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A] m-0">Quét QR đăng nhập</h2>
              <p className="text-[13px] text-slate-500 mt-0.5 mb-0">
                Mở ứng dụng di động để quét mã xác nhận cho vai trò{' '}
                <strong>{selectedRole === 'ADMIN' ? 'Quản trị viên' : 'Giảng viên'}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <QRCodeCanvas
              value={qrSessionPayload || `UTH_PORTAL_LOGIN:${selectedRole}`}
              size={196}
              level="M"
            />
          </div>

          <button
            type="button"
            onClick={handleConfirmQrDemo}
            className="w-full h-11 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-[14px] font-semibold border-none cursor-pointer transition-colors"
          >
            Xác nhận đăng nhập từ App (Demo)
          </button>
        </div>
      </AnimatedModal>

      {/* Modal: Hỗ trợ Phòng CNTT & Tài khoản Dùng thử */}
      <AnimatedModal
        open={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        maxWidthClass="max-w-md"
      >
        <div className="w-full rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] m-0">Hỗ trợ Phòng CNTT</h2>
                <p className="text-[13px] text-slate-500 mt-0.5 mb-0">
                  Email: cntt@ut.edu.vn • Tầng 2, Tòa nhà A
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSupportModal(false)}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {IS_DEMO_MODE && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5 text-[13.5px]">
              <div className="font-semibold text-[#0F172A]">Tài khoản dùng thử (DEMO_MODE):</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('FACULTY');
                    setLoginForm({ email: 'giangvien@ut.edu.vn', password: 'Admin@2026' });
                    setShowSupportModal(false);
                  }}
                  className="p-2.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-left cursor-pointer transition-colors"
                >
                  <div className="font-bold text-[#1E3A5F] text-[13px]">Giảng viên mẫu</div>
                  <div className="text-xs text-slate-500 font-mono truncate">giangvien@ut.edu.vn</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('ADMIN');
                    setLoginForm({ email: 'admin@ut.edu.vn', password: 'Admin@2026' });
                    setShowSupportModal(false);
                  }}
                  className="p-2.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-left cursor-pointer transition-colors"
                >
                  <div className="font-bold text-[#1E3A5F] text-[13px]">Quản trị viên mẫu</div>
                  <div className="text-xs text-slate-500 font-mono truncate">admin@ut.edu.vn</div>
                </button>
              </div>
              <div className="text-xs text-slate-500">
                Mật khẩu chung: <strong className="font-mono text-[#0F172A]">Admin@2026</strong>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowSupportModal(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13.5px] font-semibold border-none cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </AnimatedModal>
    </div>
  );
}
