// src/components/MobileNavigation.jsx - Thanh Điều Hướng Đáy "Floating Glass Pill Dock" (iOS 18 + SlidingIndicator)
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Wallet, ClipboardCheck, LayoutGrid } from 'lucide-react';
import { SlidingIndicator } from './AnimatePrimitives';

export default function MobileNavigation({ activeCourseSession = null, spotCheckState = null }) {
  const { pathname } = useLocation();
  const isSessionLive = Boolean(activeCourseSession?.isOpen);
  const isSpotCheckUrgent = Boolean(spotCheckState?.isActive);

  const tabs = [
    {
      to: '/student',
      label: 'Ví & Lớp Học',
      isActive: pathname === '/' || pathname === '/student' || pathname === '/wallet',
      icon: Wallet,
      showLive: isSessionLive || isSpotCheckUrgent
    },
    {
      to: '/history',
      label: 'Sổ Chuyên Cần',
      isActive: pathname === '/history',
      icon: ClipboardCheck,
      showLive: false
    },
    {
      to: '/services',
      label: 'Dịch Vụ Số',
      isActive: pathname === '/services' || pathname === '/portal',
      icon: LayoutGrid,
      showLive: false
    }
  ];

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
          width: calc(100% - 24px);
          max-width: 400px;
          height: 66px;
          padding: 6px;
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
        className="student-pill-dock rounded-[24px] bg-white/92 backdrop-blur-xl border border-slate-200/90 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.16)] flex items-center justify-between gap-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={`relative flex-1 h-[52px] rounded-[18px] flex flex-col items-center justify-center gap-1 no-underline transition-colors ${
                tab.isActive
                  ? 'text-[var(--student-primary,#1E3A5F)] font-bold'
                  : 'text-slate-500 hover:text-[#0F172A] font-medium'
              }`}
            >
              {tab.isActive && (
                <SlidingIndicator
                  layoutId="student-bottom-nav-pill"
                  className="absolute inset-0 rounded-[18px] bg-[var(--student-primary-soft,#EFF6FF)] border border-[var(--student-primary-border,#BFDBFE)] shadow-[0_2px_10px_rgba(15,23,42,0.08)]"
                />
              )}
              <span className="relative z-10 inline-flex items-center justify-center">
                <Icon
                  size={19}
                  strokeWidth={tab.isActive ? 2.4 : 2}
                  className={tab.isActive ? 'text-[var(--student-primary,#1E3A5F)]' : ''}
                />
                {tab.showLive && (
                  <span
                    className={`absolute -top-0.5 -right-2 w-2.5 h-2.5 rounded-full border-2 border-white ${
                      isSpotCheckUrgent
                        ? 'bg-[#F59E0B] nav-live-dot-urgent'
                        : 'bg-[#10B981] nav-live-dot'
                    }`}
                    title={
                      isSpotCheckUrgent
                        ? 'Đang có yêu cầu hậu kiểm Spot-Check!'
                        : `Lớp ${activeCourseSession?.courseCode || ''} đang mở điểm danh`
                    }
                  />
                )}
              </span>
              <span className="relative z-10 text-[11px] leading-none tracking-[0.1px] whitespace-nowrap">
                {tab.label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
