// src/utils/studentThemeTuner.js - Bộ tinh chỉnh bảng màu thời gian thực cho App Sinh viên

const STORAGE_KEY = 'uth_student_theme_tuning_v2';

export const DEFAULT_STUDENT_THEME = {
  hue: 221,
  sat: 83,
  light: 52,
  surfaceTint: 18
};

export const STUDENT_THEME_PRESETS = [
  {
    id: 'cobalt',
    label: 'Xanh Hiện Đại',
    swatch: '#2563EB',
    values: { hue: 221, sat: 83, light: 52, surfaceTint: 18 }
  },
  {
    id: 'sky',
    label: 'Xanh Biển Sáng',
    swatch: '#0284C7',
    values: { hue: 201, sat: 90, light: 44, surfaceTint: 20 }
  },
  {
    id: 'teal',
    label: 'Ngọc Lục Bảo',
    swatch: '#0D9488',
    values: { hue: 174, sat: 82, light: 34, surfaceTint: 18 }
  },
  {
    id: 'navy',
    label: 'Học thuật Navy',
    swatch: '#1E3A5F',
    values: { hue: 214, sat: 52, light: 25, surfaceTint: 28 }
  }
];

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, Number(val)));
}

export function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const light = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c; g = x; b = 0;
  } else if (hue < 120) {
    r = x; g = c; b = 0;
  } else if (hue < 180) {
    r = 0; g = c; b = x;
  } else if (hue < 240) {
    r = 0; g = x; b = c;
  } else if (hue < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }

  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function normalizeStudentTheme(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_STUDENT_THEME };
  return {
    hue: clamp(raw.hue ?? DEFAULT_STUDENT_THEME.hue, 165, 260),
    sat: clamp(raw.sat ?? DEFAULT_STUDENT_THEME.sat, 20, 95),
    light: clamp(raw.light ?? DEFAULT_STUDENT_THEME.light, 18, 56),
    surfaceTint: clamp(raw.surfaceTint ?? DEFAULT_STUDENT_THEME.surfaceTint, 0, 100)
  };
}

export function loadStudentTheme() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STUDENT_THEME };
    return normalizeStudentTheme(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STUDENT_THEME };
  }
}

export function saveStudentTheme(theme) {
  const clean = normalizeStudentTheme(theme);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {}
  return clean;
}

export function computeStudentThemeTokens(theme) {
  const { hue, sat, light, surfaceTint } = normalizeStudentTheme(theme);
  const primaryHex = hslToHex(hue, sat, light);
  const primaryLightHex = hslToHex(Math.max(165, hue - 4), Math.min(96, sat + 4), Math.min(62, light + 8));
  const primaryHoverHex = hslToHex(hue, Math.min(95, sat + 4), Math.max(14, light - 7));
  const primarySoftHex = hslToHex(hue, Math.min(90, Math.max(35, sat * 0.9)), 96);
  const primaryBorderHex = hslToHex(hue, Math.min(82, Math.max(28, sat * 0.72)), 88);
  const accentHex = hslToHex(160, 80, 38);

  const sSat = Math.round(surfaceTint * 0.36);
  const sLight = Math.round(98.5 - surfaceTint * 0.024);
  const surfaceHex = hslToHex(hue, sSat, sLight);
  const backdropStartHex = hslToHex(hue, Math.round(surfaceTint * 0.45), 95);
  const backdropEndHex = hslToHex((hue + 14) % 360, Math.round(surfaceTint * 0.32), 97);

  return {
    primaryHex,
    primaryLightHex,
    primaryHoverHex,
    primarySoftHex,
    primaryBorderHex,
    accentHex,
    surfaceHex,
    backdropStartHex,
    backdropEndHex
  };
}

export function applyStudentTheme(theme) {
  const tokens = computeStudentThemeTokens(theme);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--student-primary', tokens.primaryHex);
    root.style.setProperty('--student-primary-light', tokens.primaryLightHex);
    root.style.setProperty('--student-primary-hover', tokens.primaryHoverHex);
    root.style.setProperty('--student-primary-soft', tokens.primarySoftHex);
    root.style.setProperty('--student-primary-border', tokens.primaryBorderHex);
    root.style.setProperty('--student-accent', tokens.accentHex);
    root.style.setProperty('--student-surface', tokens.surfaceHex);
    root.style.setProperty('--student-backdrop-start', tokens.backdropStartHex);
    root.style.setProperty('--student-backdrop-end', tokens.backdropEndHex);
  }
  return tokens;
}
