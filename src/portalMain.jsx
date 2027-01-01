// src/portalMain.jsx - Entry Point Độc Lập cho Cổng Thông Tin Web Giảng Viên & Quản Trị Viên (Port 5174)
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AnimateUIProvider } from '@animate-ui/react/provider';
import { ReducedMotionConfig } from '@animate-ui/react/utils/motion';
import FacultyDashboard from './components/FacultyDashboard';
import './index.css';

const isRootAdminPath =
  typeof window !== 'undefined' &&
  (window.location.pathname.startsWith('/admin') || window.location.search.includes('mode=admin'));

class PortalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error) {
    console.error('UTH-TrustID Portal Runtime Error:', error);
    if (!sessionStorage.getItem('uth_portal_recovered')) {
      sessionStorage.setItem('uth_portal_recovered', 'true');
      try {
        localStorage.removeItem('uth_courses_catalog_v5');
        localStorage.removeItem('faculty_user');
      } catch {}
      window.location.reload();
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', background: '#F4F7FA', color: '#0F172A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', fontFamily: '"Inter", sans-serif' }}>
          <div style={{ maxWidth: '440px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '24px', padding: '28px 24px', boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.12)' }}>
            <h2 style={{ color: '#1E3A5F', fontSize: '18px', fontWeight: 700, margin: '0 0 8px' }}>
              Đang đồng bộ lại Cổng Giảng Viên &amp; Quản Trị
            </h2>
            <p style={{ color: '#475569', fontSize: '13.5px', lineHeight: 1.5, margin: '0 0 18px' }}>
              {String(this.state.error?.message || 'Phát hiện dữ liệu đệm cũ.')}
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                sessionStorage.clear();
                window.location.reload();
              }}
              style={{ width: '100%', padding: '12px 20px', borderRadius: '14px', border: 'none', background: '#1E3A5F', color: '#FFFFFF', fontWeight: 700, fontSize: '14px', cursor: 'pointer' }}
            >
              Làm mới &amp; mở lại Cổng Web
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('portal-root')).render(
  <React.StrictMode>
    <PortalErrorBoundary>
      <AnimateUIProvider tempo={1}>
        <ReducedMotionConfig>
          <FacultyDashboard initialMode={isRootAdminPath ? 'ADMIN' : 'FACULTY'} />
        </ReducedMotionConfig>
      </AnimateUIProvider>
    </PortalErrorBoundary>
  </React.StrictMode>
);

