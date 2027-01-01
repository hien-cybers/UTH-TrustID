// src/components/MobileNavigation.jsx - Thanh Điều Hướng Đáy Kiểu iOS 18 + Nút Quét QR Nổi Ở Giữa
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Wallet, ClipboardCheck, QrCode, Search, LayoutGrid } from 'lucide-react';
import { SlidingIndicator } from './AnimatePrimitives';

export default function MobileNavigation({ activeCourseSession = null, spotCheckState = null }) {
  const { pathname, search } = useLocation();
  const isSessionLive = Boolean(activeCourseSession?.isOpen);
  const isSpotCheckUrgent = Boolean(spotCheckState?.isActive);
  const isScanActive = pathname === '/scan';
  const params = new URLSearchParams(search);
  const serviceTab = params.get('tab') || 'lookup';

  const leftTabs = [
    {
      to: '/student',
      label: 'Ví DID',
      isActive: pathname === '/' || pathname === '/student' || pathname === '/wallet',
      icon: Wallet
    },
    {
      to: '/history',
      label: 'Chuyên cần',
      isActive: pathname === '/history',
      icon: ClipboardCheck
    }
  ];

  const rightTabs = [
    {
      to: '/services?tab=lookup',
      label: 'Tra cứu',
      isActive: (pathname === '/services' || pathname === '/portal') && serviceTab === 'lookup',
      icon: Search
    },
    {
      to: '/services?tab=services',
      label: 'Dịch vụ',
      isActive: (pathname === '/services' || pathname === '/portal') && serviceTab !== 'lookup',
      icon: LayoutGrid
    }
  ];

  const renderTab = (tab) => {
    const Icon = tab.icon;
    return (
      <NavLink
        key={tab.to}
        to={tab.to}
        className={`relative flex-1 h-[50px] rounded-[16px] flex flex-col items-center justify-center gap-1 no-underline transition-colors ${
          tab.isActive
            ? 'text-[var(--student-primary,#1E3A5F)] font-bold'
            : 'text-slate-500 hover:text-[#0F172A] font-medium'
        }`}
      >
        {tab.isActive && (
          <SlidingIndicator
            layoutId="student-bottom-nav-pill"
            className="absolute inset-0 rounded-[16px] bg-[var(--student-primary-soft,#EFF6FF)] border border-[var(--student-primary-border,#BFDBFE)] shadow-[0_2px_8px_rgba(15,23,42,0.06)]"
          />
        )}
        <span className="relative z-10 inline-flex items-center justify-center">
          <Icon
            size={18}
            strokeWidth={tab.isActive ? 2.3 : 2}
            className={tab.isActive ? 'text-[var(--student-primary,#1E3A5F)]' : ''}
          />
        </span>
        <span className="relative z-10 text-[10.5px] leading-none whitespace-nowrap">
          {tab.label}
        </span>
      </NavLink>
    );
  };

  return (
    <>
      <style>{`
        @keyframes navLivePulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.32); opacity: 0.6; }
        }
        .student-pill-dock {
          position: absolute;
          bottom: calc(12px + env(safe-area-inset-bottom, 0px));
          left: 50%;
          transform: translateX(-50%);
          width: calc(100% - 20px);
          max-width: 406px;
          height: 64px;
          padding: 6px 8px;
          z-index: 100;
          box-sizing: border-box;
        }
        @media (max-width: 480px) {
          .student-pill-dock {
            position: fixed;
          }
        }
        .nav-live-dot {
          animation: navLivePulse 1.5s infinite ease-in-out;
        }
        .nav-live-dot-urgent {
          animation: navLivePulse 0.85s infinite ease-in-out;
        }
      `}</style>

      <nav
        aria-label="Điều hướng Ví Sinh viên"
        className="student-pill-dock rounded-[24px] bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.16)] flex items-center justify-between gap-1 overflow-visible"
      >
        {/* 2 Tab bên trái */}
        <div className="flex items-center flex-1 gap-1">
          {leftTabs.map(renderTab)}
        </div>

        {/* Nút Quét QR Nổi Ở Giữa (Floating Center FAB) */}
        <div className="relative flex flex-col items-center justify-center px-1.5 shrink-0">
          <NavLink
            to="/scan"
            aria-label="Quét mã QR điểm danh"
            title="Quét mã QR điểm danh"
            className="btn-press relative -mt-7 w-[58px] h-[58px] rounded-full text-white flex items-center justify-center no-underline ring-4 ring-white shadow-[0_12px_26px_-6px_rgba(15,23,42,0.38)] transition-transform hover:scale-[1.04] active:scale-95"
            style={{
              backgroundColor: isSpotCheckUrgent
                ? '#F59E0B'
                : 'var(--student-primary, #1E3A5F)'
            }}
          >
            <QrCode size={26} strokeWidth={2.2} />
            {(isSessionLive || isSpotCheckUrgent) && (
              <span
                className={`absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                  isSpotCheckUrgent
                    ? 'bg-[#F59E0B] nav-live-dot-urgent'
                    : 'bg-[#10B981] nav-live-dot'
                }`}
              />
            )}
          </NavLink>
          <span
            className={`text-[10px] font-bold leading-none mt-1 whitespace-nowrap ${
              isScanActive
                ? 'text-[var(--student-primary,#1E3A5F)]'
                : 'text-slate-600'
            }`}
          >
            Quét QR
          </span>
        </div>

        {/* 2 Tab bên phải */}
        <div className="flex items-center flex-1 gap-1">
          {rightTabs.map(renderTab)}
        </div>
      </nav>
    </>
  );
}
