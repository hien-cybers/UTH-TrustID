// src/components/StudentThemeTuner.jsx - Bộ tinh chỉnh màu sắc trực tiếp cho App Sinh viên
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Palette, RotateCcw, Copy, Check, X, Minus, Plus } from 'lucide-react';
import {
  DEFAULT_STUDENT_THEME,
  STUDENT_THEME_PRESETS,
  computeStudentThemeTokens,
  applyStudentTheme,
  saveStudentTheme
} from '../utils/studentThemeTuner';

const SLIDERS = [
  { key: 'hue', label: 'Tông màu chính', unit: '°', min: 165, max: 260, step: 1 },
  { key: 'sat', label: 'Độ đậm màu', unit: '%', min: 20, max: 90, step: 1 },
  { key: 'light', label: 'Độ sáng màu', unit: '%', min: 18, max: 52, step: 1 },
  { key: 'surfaceTint', label: 'Độ dịu nền', unit: '%', min: 0, max: 100, step: 2 }
];

export default function StudentThemeTuner({ isOpen, onClose, theme, onThemeChange }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || typeof document === 'undefined') return null;

  const tokens = computeStudentThemeTokens(theme);

  const updateTheme = (next) => {
    const saved = saveStudentTheme(next);
    applyStudentTheme(saved);
    if (onThemeChange) onThemeChange(saved);
  };

  const handleAdjust = (key, delta, min, max) => {
    const nextVal = Math.min(max, Math.max(min, Number(theme[key]) + delta));
    updateTheme({ ...theme, [key]: nextVal });
  };

  const handleReset = () => {
    updateTheme({ ...DEFAULT_STUDENT_THEME });
  };

  const handleCopyHex = () => {
    const text = `Chủ đạo: ${tokens.primaryHex} | Nền: ${tokens.surfaceHex}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99997] flex items-end sm:items-center justify-center p-3 sm:p-5 bg-slate-900/20 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tinh chỉnh màu giao diện"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-[28px] bg-white border border-slate-200/90 shadow-[0_24px_64px_-14px_rgba(15,23,42,0.22)] p-5 space-y-4 font-sans text-[#0F172A] animate-spring-pop"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0"
              style={{ backgroundColor: tokens.primaryHex }}
            >
              <Palette size={18} />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#0F172A] m-0">
                Tinh chỉnh màu giao diện
              </h2>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Kéo thanh hoặc bấm − / + để xem đổi màu trực tiếp
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng màu"
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer flex items-center justify-center shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-2 gap-2">
          {STUDENT_THEME_PRESETS.map((preset) => {
            const isMatch =
              theme.hue === preset.values.hue &&
              theme.sat === preset.values.sat &&
              theme.light === preset.values.light;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateTheme(preset.values)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                  isMatch
                    ? 'bg-slate-50 border-slate-400 text-[#0F172A] shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                  style={{ backgroundColor: preset.swatch }}
                />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>

        {/* 4 Sliders with - / + steppers */}
        <div className="space-y-3 pt-1">
          {SLIDERS.map((s) => {
            const val = Number(theme[s.key]);
            return (
              <div key={s.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#334155]">{s.label}</span>
                  <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                    {val}
                    {s.unit}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Giảm ${s.label}`}
                    onClick={() => handleAdjust(s.key, -s.step * 2, s.min, s.max)}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border-none cursor-pointer flex items-center justify-center shrink-0"
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={val}
                    onChange={(e) => updateTheme({ ...theme, [s.key]: Number(e.target.value) })}
                    className="flex-1 h-2 rounded-full cursor-pointer"
                    style={{ accentColor: tokens.primaryHex }}
                  />
                  <button
                    type="button"
                    aria-label={`Tăng ${s.label}`}
                    onClick={() => handleAdjust(s.key, s.step * 2, s.min, s.max)}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border-none cursor-pointer flex items-center justify-center shrink-0"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Hex Preview + Copy */}
        <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 min-w-0 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-4 h-4 rounded-md border border-black/10 shrink-0"
                style={{ backgroundColor: tokens.primaryHex }}
              />
              <strong className="text-[#0F172A]">{tokens.primaryHex}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-4 h-4 rounded-md border border-slate-300 shrink-0"
                style={{ backgroundColor: tokens.surfaceHex }}
              />
              <strong className="text-slate-600">{tokens.surfaceHex}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyHex}
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[#0F172A] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
            <span>{copied ? 'Đã chép' : 'Chép mã'}</span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border-none cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw size={13} />
            <span>Mặc định</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl text-white text-[13px] font-bold border-none cursor-pointer shadow-xs transition-opacity hover:opacity-95"
            style={{ backgroundColor: tokens.primaryHex }}
          >
            Áp dụng &amp; Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
