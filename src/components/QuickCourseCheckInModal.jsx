// src/components/QuickCourseCheckInModal.jsx - Mở nhanh điểm danh cho môn đã lưu, yêu cầu nhập PIN 6 số trên màn chiếu (chống điểm danh ngoài hành lang)
import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { BellRing, Fingerprint, QrCode, Minimize2, MapPin, Wifi, Radio, Loader2, KeyRound } from 'lucide-react';

export default function QuickCourseCheckInModal({
  isOpen,
  session,
  classroomPin = '',
  onClassroomPinChange,
  loading = false,
  errorMsg = '',
  onConfirmQuickCheckIn,
  onOpenCameraScan,
  onMinimize
}) {
  const navigate = useNavigate();
  if (!isOpen || !session?.isOpen || typeof document === 'undefined') return null;

  const handleOpenCamera = () => {
    if (onOpenCameraScan) {
      onOpenCameraScan();
    } else {
      if (onMinimize) onMinimize();
      navigate('/scan');
    }
  };

  const isCampusWifi = session.networkMode === 'CAMPUS_WIFI';
  const cleanPin = String(classroomPin || '').replace(/\D/g, '').slice(0, 6);
  const canSubmit = cleanPin.length === 6 && !loading;

  return createPortal(
    <div
      className="fixed inset-0 z-[99996] flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-xs"
      onClick={onMinimize}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Thông báo điểm danh nhanh"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[372px] rounded-[28px] bg-white border border-slate-200/90 shadow-[0_24px_64px_-14px_rgba(15,23,42,0.22)] p-6 text-center space-y-4 font-sans text-[#0F172A] animate-spring-pop"
      >
        {/* Top Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11.5px] font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#10B981] uth-status-dot" />
          <span>Môn học đã lưu • Mở điểm danh mới</span>
        </div>

        {/* Icon */}
        <div
          className="w-14 h-14 rounded-[18px] mx-auto flex items-center justify-center text-white shadow-md"
          style={{ backgroundColor: 'var(--student-primary, #2563EB)' }}
        >
          <BellRing size={24} />
        </div>

        {/* Course info */}
        <div className="space-y-1">
          <h3 className="font-academic text-[20px] font-bold text-[#0F172A] m-0 leading-snug">
            {session.courseCode} • Buổi {session.sessionNumber || 1}
          </h3>
          <p className="text-[13.5px] font-semibold text-slate-700 m-0">
            {session.courseName || 'Lớp học phần đang mở'}
          </p>
          <p className="text-xs text-slate-500 m-0 pt-1 leading-relaxed">
            Nhập <strong>Mã PIN 6 số trên màn chiếu</strong> để điểm danh nhanh mà không cần mở camera.
          </p>
        </div>

        {/* Info Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11.5px] font-semibold">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 text-slate-700">
            <MapPin size={12} className="text-[var(--student-primary,#2563EB)]" />
            <span>
              Phòng {session.room || 'A2-301'} (≤ {session.radius || 35}m)
            </span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 text-slate-700">
            {isCampusWifi ? (
              <Wifi size={12} className="text-[#2563EB]" />
            ) : (
              <Radio size={12} className="text-[#0D9488]" />
            )}
            <span>{isCampusWifi ? 'Wi-Fi Trường' : 'Mạng tự do (4G/5G)'}</span>
          </span>
        </div>

        {/* Mandatory 6-digit Projector PIN input (closes remote 1-tap attendance gap) */}
        <div className="text-left space-y-1.5">
          <label
            htmlFor="quick-checkin-pin-input"
            className="text-[11.5px] font-semibold text-slate-600 flex items-center gap-1.5"
          >
            <KeyRound size={13} className="text-[var(--student-primary,#2563EB)]" />
            <span>Mã PIN 6 số trên màn chiếu phòng học</span>
          </label>
          <input
            id="quick-checkin-pin-input"
            type="tel"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={cleanPin}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, '').slice(0, 6);
              if (onClassroomPinChange) onClassroomPinChange(next);
            }}
            placeholder="Nhập 6 chữ số trên bảng…"
            className="w-full h-12 px-4 rounded-2xl bg-[#F8FAFC] border-2 border-slate-200 focus:border-[var(--student-primary,#2563EB)] focus:bg-white text-center font-mono text-xl font-bold tracking-[0.35em] text-[#0F172A] outline-none transition-colors"
          />
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Primary CTA */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={onConfirmQuickCheckIn}
            className="btn-press w-full h-12 px-4 rounded-2xl text-white text-[13.5px] font-bold border-none shadow-md cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            style={{ backgroundColor: 'var(--student-primary, #2563EB)' }}
          >
            {loading ? <Loader2 size={17} className="animate-spin" /> : <Fingerprint size={18} />}
            <span>{loading ? 'Đang xác nhận…' : 'Xác nhận PIN & Điểm danh ngay'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleOpenCamera}
              className="h-10 px-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <QrCode size={14} />
              <span>Quét bằng Camera</span>
            </button>

            <button
              type="button"
              onClick={onMinimize}
              className="h-10 px-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Minimize2 size={14} />
              <span>Thu gọn</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
