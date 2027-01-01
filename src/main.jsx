// src/main.jsx - Phân tách tuyệt đối Miền Sinh Viên (Port 5173) và Miền Giảng Viên & Admin (Port 5174)
import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { AnimateUIProvider } from '@animate-ui/react/provider';
import { ReducedMotionConfig } from '@animate-ui/react/utils/motion';
import './styles/nativeApp.css';
import './styles/animations.css';
import './styles/appPro.css';
import './index.css';

const StudentApp = lazy(() => import('./App.jsx'));
const FacultyDashboard = lazy(() => import('./components/FacultyDashboard.jsx'));

const isFacultyPortalEnv =
  typeof window !== 'undefined' &&
  (window.location.port === '5174' ||
    window.location.pathname.startsWith('/portal') ||
    window.location.pathname.startsWith('/faculty') ||
    window.location.pathname.startsWith('/admin'));

// Hủy mọi Service Worker cũ để tránh lỗi cache trắng màn hình khi chạy Vite Dev Server
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister());
  });
}

const isRootAdminPath =
  typeof window !== 'undefined' &&
  (window.location.pathname.startsWith('/admin') || window.location.search.includes('mode=admin'));

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error) {
    console.error('Runtime Error:', error);
    if (!sessionStorage.getItem('uth_auto_recovered')) {
      sessionStorage.setItem('uth_auto_recovered', 'true');
      try {
        localStorage.removeItem('trustid_profile');
        localStorage.removeItem('uth_courses_catalog_v5');
        sessionStorage.removeItem('uth_spot_check_state');
      } catch {}
      window.location.reload();
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', background: '#F4F7FA', color: '#0F172A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', fontFamily: '"Inter", sans-serif' }}>
          <div style={{ maxWidth: '420px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '24px', padding: '28px 24px', boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.12)' }}>
            <h2 style={{ color: '#1E3A5F', fontSize: '18px', fontWeight: 700, margin: '0 0 8px' }}>
              Đang khôi phục phiên làm việc
            </h2>
            <p style={{ color: '#475569', fontSize: '13px', lineHeight: 1.5, margin: '0 0 18px' }}>
              {String(this.state.error?.message || 'Phát hiện dữ liệu bộ nhớ đệm cũ không tương thích.')}
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                sessionStorage.clear();
                if ('indexedDB' in window) {
                  try { indexedDB.deleteDatabase('UTHTRUSTID_DB'); } catch {}
                }
                window.location.reload();
              }}
              style={{ width: '100%', padding: '12px 20px', borderRadius: '14px', border: 'none', background: '#1E3A5F', color: '#FFFFFF', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' }}
            >
              Làm mới bộ nhớ &amp; mở lại ứng dụng
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('portal-root') || document.getElementById('root');

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <AnimateUIProvider tempo={1}>
        <ReducedMotionConfig>
          <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#F4F7FA' }} />}>
            {isFacultyPortalEnv ? (
              <FacultyDashboard initialMode={isRootAdminPath ? 'ADMIN' : 'FACULTY'} />
            ) : (
              <StudentApp />
            )}
          </Suspense>
        </ReducedMotionConfig>
      </AnimateUIProvider>
    </RootErrorBoundary>
  </React.StrictMode>
);
