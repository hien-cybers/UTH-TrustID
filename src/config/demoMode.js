// src/config/demoMode.js - Cô lập toàn bộ tính năng Demo / Kiểm thử bằng biến môi trường VITE_DEMO_MODE
// Khi triển khai thực tế (Production), đặt VITE_DEMO_MODE=false trong .env để tắt hoàn toàn các nút mô phỏng.

export const IS_DEMO_MODE =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_MODE !== undefined
    ? String(import.meta.env.VITE_DEMO_MODE).toLowerCase() !== 'false'
    : true;

export const OFFICIAL_EMAIL_DOMAIN = 'ut.edu.vn';
