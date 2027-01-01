// src/utils/theme.js - Chuẩn hóa Giao diện Sáng (Light Mode #F4F7FA) toàn hệ thống
export function toggleTheme() {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.remove('dark');
    root.classList.add('light');
    root.setAttribute('data-theme', 'light');
  }
  try {
    localStorage.setItem('uth_theme', 'light');
  } catch {}
  return false;
}

export function getInitialThemeIsDark() {
  toggleTheme();
  return false;
}
