// src/utils/studentThemeTuner.js - Bộ tinh chỉnh bảng màu thời gian thực cho App Sinh viên

const STORAGE_KEY = 'uth_student_theme_tuning_v1';

export const DEFAULT_STUDENT_THEME = {
  hue: 214,
  sat: 52,
  light: 25,
  surfaceTint: 35
};

export const STUDENT_THEME_PRESETS = [
  {
    id: 'navy',
    label: 'Học thuật Navy',
    swatch: '#1E3A5F',
    values: { hue: 214, sat: 52, light: 25, surfaceTint: 35 }
  },
  {
    id: 'blue',
    label: 'Xanh Dương',
    swatch: '#1456E0',
    values: { hue: 221, sat: 83, light: 48, surfaceTint: 30 }
  },
  {
    id: 'teal',
    label: 'Ngọc Lục Bảo',
    swatch: '#0F8A7F',
    values: { hue: 175, sat: 80, light: 30, surfaceTint: 30 }
  },
  {
    id: 'indigo',
    label: 'Chàm Hiện Đại',
    swatch: '#272CB0',
    values: { hue: 238, sat: 64, light: 42, surfaceTint: 32 }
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
    sat: clamp(raw.sat ?? DEFAULT_STUDENT_THEME.sat, 20, 90),
    light: clamp(raw.light ?? DEFAULT_STUDENT_THEME.light, 18, 52),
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
  const primaryHoverHex = hslToHex(hue, Math.min(95, sat + 4), Math.max(12, light - 6));
  const primarySoftHex = hslToHex(hue, Math.min(85, Math.max(30, sat * 0.85)), 95);
  const primaryBorderHex = hslToHex(hue, Math.min(78, Math.max(24, sat * 0.7)), 84);
  const accentHex = hslToHex(173, 80, 32);

  // Điều chỉnh độ dịu nền: 0 = trắng xám trung tính, 100 = ánh màu dịu rõ hơn
  const sSat = Math.round(surfaceTint * 0.42);
  const sLight = Math.round(98.5 - surfaceTint * 0.032);
  const surfaceHex = hslToHex(hue, sSat, sLight);
  const backdropStartHex = hslToHex(hue, Math.round(surfaceTint * 0.46), 95);
  const backdropEndHex = hslToHex((hue + 14) % 360, Math.round(surfaceTint * 0.34), 97);

  return {
    primaryHex,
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
