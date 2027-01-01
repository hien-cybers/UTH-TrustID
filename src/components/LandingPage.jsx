import React, { useState, useEffect, Fragment } from 'react';
import {
  SlidingIndicator,
  AnimatedModal,
  AnimatedNumber,
  Tilt3DCard,
  Interactive3DShield
} from './AnimatePrimitives';
import {
  ShieldCheck,
  ArrowRight,
  ArrowUp,
  Play,
  Layers,
  Zap,
  Fingerprint,
  IdCard,
  GitBranch,
  CheckCircle2,
  Building2,
  MonitorCheck,
  ShieldAlert,
  ExternalLink,
  QrCode,
  Database,
  X
} from 'lucide-react';

const GITHUB_REPO_URL = 'https://github.com/hien-cybers/UTH-TrustID';

function GitHubIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

const NAV_ITEMS = [
  { id: 'HOME', label: 'Trang chủ' },
  { id: 'TECH', label: 'Công nghệ' },
  { id: 'SYSTEM', label: 'Phân hệ' },
  { id: 'RESULTS', label: 'Kết quả' },
  { id: 'TEAM', label: 'Đơn vị' }
];

const CORE_TECH_CARDS = [
  {
    id: 'W3C_DID',
    title: 'Định danh số W3C DID',
    desc: 'Cấp phát và quản lý danh tính số theo chuẩn W3C, giúp xác thực rõ ràng và đồng bộ dữ liệu học vụ toàn trường.',
    tags: ['W3C DID 1.0', 'Chứng chỉ VC'],
    icon: <IdCard className="w-6 h-6 text-[#6D28D9]" />
  },
  {
    id: 'WEBAUTHN',
    title: 'Xác thực không mật khẩu',
    desc: 'Đăng nhập và ký xác nhận bằng sinh trắc học (Passkey), gắn liền thiết bị cá nhân để ngăn chặn điểm danh hộ.',
    tags: ['FIDO2 Passkey', 'Khóa thiết bị'],
    icon: <Fingerprint className="w-6 h-6 text-[#6D28D9]" />
  },
  {
    id: 'MERKLE',
    title: 'Cây băm Merkle Tree',
    desc: 'Tổng hợp dữ liệu điểm danh thành một mã băm duy nhất trên Blockchain, dễ dàng kiểm chứng và chống sửa đổi.',
    tags: ['Keccak256', 'Bằng chứng số'],
    icon: <GitBranch className="w-6 h-6 text-[#6D28D9]" />
  }
];

const OVERVIEW_STEPS = [
  {
    id: 'st-1',
    stepNum: 'Bước 01',
    title: 'Mở phiên điểm danh',
    sub: 'Tạo mã QR tự động đổi mới liên tục',
    icon: <QrCode className="w-5 h-5 text-[#6D28D9]" />
  },
  {
    id: 'st-2',
    stepNum: 'Bước 02',
    title: 'Xác thực tại lớp',
    sub: 'Kiểm tra chữ ký số & vị trí phòng học',
    icon: <Fingerprint className="w-5 h-5 text-[#6D28D9]" />
  },
  {
    id: 'st-3',
    stepNum: 'Bước 03',
    title: 'Kiểm chứng toàn vẹn',
    sub: 'Gom nhóm dữ liệu bằng cây băm Merkle',
    icon: <Layers className="w-5 h-5 text-[#6D28D9]" />
  },
  {
    id: 'st-4',
    stepNum: 'Bước 04',
    title: 'Cấp chứng nhận & báo cáo',
    sub: 'Lưu chứng chỉ số & xuất bảng điểm Excel',
    icon: <Database className="w-5 h-5 text-[#6D28D9]" />
  }
];

const PORTAL_MODULES = [
  {
    step: '01',
    role: 'DÀNH CHO GIẢNG VIÊN',
    title: 'Cổng Giảng viên',
    badge: '9 Chức năng lớp học',
    loginRole: 'FACULTY',
    ctaLabel: 'Vào Cổng Giảng viên',
    icon: <MonitorCheck className="w-5 h-5 text-white" />,
    barColor: 'from-[#16345E] to-[#2563EB]',
    iconBg: 'from-[#16345E] to-[#2563EB]',
    points: [
      'Quản lý danh sách lớp, mở mã QR điểm danh đổi tự động và trình chiếu toàn màn hình trên giảng đường.',
      'Theo dõi vị trí điểm danh trực quan trong phạm vi phòng học và kiểm tra nhanh ngẫu nhiên 60 giây.',
      'Cấp chứng chỉ chuyên cần cho sinh viên và xuất báo cáo điểm danh ra tệp Excel (.xlsx) chỉ với một chạm.'
    ]
  },
  {
    step: '02',
    role: 'DÀNH CHO QUẢN TRỊ VIÊN',
    title: 'Cổng Quản trị Hệ thống',
    badge: '10 Phân hệ quản trị',
    loginRole: 'ADMIN',
    ctaLabel: 'Vào Cổng Quản trị',
    icon: <Building2 className="w-5 h-5 text-white" />,
    barColor: 'from-[#5B21B6] to-[#7C3AED]',
    iconBg: 'from-[#6D28D9] to-[#4F46E5]',
    points: [
      'Quản lý tài khoản cán bộ, giảng viên, sinh viên và cấp phát định danh số (DID) tập trung.',
      'Tổng hợp cây băm Merkle Tree và lưu dấu toàn vẹn dữ liệu lên mạng Blockchain.',
      'Thiết lập quy định bảo mật Passkey, khóa thiết bị khẩn cấp và theo dõi nhật ký vận hành toàn trường.'
    ]
  }
];

const RESULT_METRICS = [
  { value: '96,4%', label: 'Tiết kiệm chi phí lưu trữ', sub: 'So với ghi lẻ từng bản ghi lên chuỗi' },
  { value: '< 2 ms', label: 'Tốc độ đối chiếu dữ liệu', sub: 'Kiểm chứng tức thì theo thời gian thực' },
  { value: '100%', label: 'Ngăn chặn gian lận QR', sub: 'Tự động từ chối mã chụp lại hoặc sai vị trí' },
  { value: '12.548+', label: 'Định danh số đang hoạt động', sub: 'Đồng bộ hơn 26.937 chứng chỉ học thuật' }
];

const DEFENSE_SCENARIOS = [
  {
    code: 'CHỐNG CHỤP LẠI MÃ QR',
    title: 'Mã QR đổi mới liên tục',
    desc: 'Ảnh chụp màn hình mã QR gửi ra ngoài lớp sẽ tự động hết hiệu lực chỉ sau vài giây.'
  },
  {
    code: 'CHỐNG GIẢ MẠO DANH TÍNH',
    title: 'Chữ ký số gắn với cá nhân',
    desc: 'Mỗi lượt điểm danh đều được đối chiếu chữ ký mật mã khớp với định danh đã đăng ký.'
  },
  {
    code: 'CHỐNG ĐIỂM DANH HỘ',
    title: 'Mỗi thiết bị một sinh viên',
    desc: 'Hệ thống phát hiện và chặn ngay khi một điện thoại cố gắng điểm danh cho nhiều tài khoản.'
  },
  {
    code: 'CHỐNG SAI LỆCH VỊ TRÍ',
    title: 'Khoanh vùng bán kính phòng học',
    desc: 'Xác nhận khoảng cách thực tế tại giảng đường và phát hiện dấu hiệu giả lập tọa độ GPS.'
  }
];

export default function LandingPage({ onOpenLogin }) {
  const [activeNav, setActiveNav] = useState('HOME');
  const [showIntroModal, setShowIntroModal] = useState(false);

  const handleNavClick = (sectionId) => {
    setActiveNav(sectionId);
    if (sectionId === 'HOME') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const targetEl = document.getElementById(`landing-section-${sectionId}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    const sectionIds = ['TECH', 'SYSTEM', 'RESULTS', 'TEAM'];
    const handleScroll = () => {
      if (window.scrollY < 200) {
        setActiveNav('HOME');
        return;
      }
      const scrollMid = window.scrollY + 220;
      for (let i = sectionIds.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(`landing-section-${sectionIds[i]}`);
        if (el && el.offsetTop <= scrollMid) {
          setActiveNav(sectionIds[i]);
          return;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      id="landing-top"
      className="min-h-screen w-full bg-[#F7F5FE] text-slate-900 font-sans overflow-x-clip relative flex flex-col antialiased"
    >
      <style>{`
        @keyframes orbitSpinClockwise {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes orbitSpinCounter {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes shieldFloatPulse {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50% { transform: translate3d(0, -6px, 0); }
        }
      `}</style>

      {/* ==================== 1. STICKY NAVBAR CHUẨN DESKTOP (64PX) ==================== */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-xs border-b border-purple-100 shadow-[0_2px_12px_rgba(109,40,217,0.04)]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-5">
          <button
            type="button"
            onClick={() => handleNavClick('HOME')}
            className="flex items-center gap-3.5 bg-transparent border-none cursor-pointer p-0 shrink-0"
          >
            <img
              src="/uth-logo.png"
              alt="UTH - University of Transport Ho Chi Minh City"
              className="h-8 w-auto object-contain block"
            />
            <span className="hidden sm:inline-block h-6 w-px bg-slate-200" />
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] flex items-center justify-center shadow-xs">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <span className="text-[17.5px] font-extrabold tracking-tight text-[#1E1B4B]">
                UTH-TrustID
              </span>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-2 text-[14px] font-semibold bg-transparent border-none cursor-pointer transition-colors ${
                    isActive ? 'text-[#6D28D9]' : 'text-slate-600 hover:text-[#6D28D9]'
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                  {isActive && (
                    <SlidingIndicator
                      layoutId="landing-nav-underline"
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#6D28D9]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#F5F3FF] border border-purple-200 text-[#4C1D95] text-[13px] font-semibold no-underline transition-colors"
            >
              <GitHubIcon className="w-3.5 h-3.5" />
              <span>Mã nguồn</span>
              <ExternalLink className="w-3 h-3 opacity-75" />
            </a>

            <button
              type="button"
              onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] hover:brightness-110 text-white text-[13.5px] font-bold border-none shadow-sm shadow-purple-500/20 cursor-pointer inline-flex items-center gap-1.5 transition-transform duration-150 hover:-translate-y-px active:scale-[0.985]"
            >
              <span>Đăng nhập</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ==================== 2. HERO BANNER VỪA KHUNG MÁY TÍNH ==================== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8F5FF] to-[#EFE9FF] border-b border-purple-100/80">
        <div className="pointer-events-none hidden lg:block absolute right-0 top-0 bottom-0 w-[54%] overflow-hidden">
          <img
            src="/uth-campus-banner.jpg"
            alt="Trường Đại học Giao thông Vận tải TP.HCM (UTH)"
            className="w-full h-full object-cover object-[70%_center]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #FFFFFF 0%, rgba(248,245,255,0.95) 16%, rgba(248,245,255,0.55) 34%, rgba(248,245,255,0.08) 56%)'
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-20"
            style={{
              background:
                'linear-gradient(0deg, #F3EEFF 0%, rgba(243,238,255,0.65) 45%, transparent 100%)'
            }}
          />
        </div>

        <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 uth-page-enter">
          {/* Cột Trái (6 cột) */}
          <div className="lg:col-span-6 space-y-4 lg:space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3EEFF] border border-[#E2D6FE] text-[#4C1D95] text-xs font-semibold shadow-2xs">
              <Building2 className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Hệ thống Định danh &amp; Điểm danh Số • Trường ĐH GTVT TP.HCM</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-4xl sm:text-[44px] xl:text-[50px] font-black tracking-tight leading-[1.08] m-0 bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#7C3AED] bg-clip-text text-transparent">
                UTH-TrustID
              </h1>
              <p className="text-[16px] sm:text-[18px] font-bold text-[#1E1B4B] m-0 leading-snug">
                Nền tảng định danh số và điểm danh thông minh tại giảng đường
              </p>
            </div>

            <p className="text-[14px] sm:text-[14.5px] text-slate-700 leading-[1.7] font-medium m-0 max-w-[530px]">
              Giải pháp hỗ trợ Giảng viên và Nhà trường tổ chức điểm danh nhanh gọn, chính xác và minh bạch nhờ định danh chuẩn <strong className="text-[#1E1B4B]">W3C DID</strong>, xác thực sinh trắc học <strong className="text-[#1E1B4B]">Passkey</strong> và lưu vết toàn vẹn bằng <strong className="text-[#1E1B4B]">Merkle Tree</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
                className="group px-5 py-3 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] hover:brightness-110 text-white text-[14px] font-bold border-none shadow-md shadow-purple-600/20 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] inline-flex items-center gap-2"
              >
                <span>Bắt đầu sử dụng</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowIntroModal(true)}
                className="px-4.5 py-3 rounded-xl bg-white hover:bg-[#F5F3FF] text-[#1E1B4B] text-[14px] font-bold border border-purple-200 shadow-2xs cursor-pointer transition-colors inline-flex items-center gap-2"
              >
                <span className="w-5 h-5 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
                <span>Xem quy trình 4 bước</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1.5 text-[13px] font-bold text-[#1E1B4B]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#6D28D9]" />
                <span>Chính xác &amp; An toàn</span>
              </span>
              <span className="h-3.5 w-px bg-purple-200" />
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#6D28D9]" />
                <span>Minh bạch dữ liệu</span>
              </span>
              <span className="h-3.5 w-px bg-purple-200" />
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#6D28D9]" />
                <span>Thao tác nhanh gọn</span>
              </span>
            </div>
          </div>

          {/* Cột Phải (6 cột): Khiên Bảo Mật 3D Tương Tác Nghiêng Đa Lớp Theo Chuột */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            <div className="lg:hidden w-full rounded-2xl overflow-hidden border border-purple-200 shadow-md mb-6">
              <img
                src="/uth-campus-banner.jpg"
                alt="Trường Đại học Giao thông Vận tải TP.HCM (UTH)"
                className="w-full h-48 sm:h-56 object-cover"
              />
            </div>

            <Interactive3DShield onClick={() => onOpenLogin && onOpenLogin('FACULTY')} />
          </div>
        </div>
      </section>

      {/* ==================== 3. BA TRỤ CỘT CÔNG NGHỆ & LUỒNG TỔNG QUAN ==================== */}
      <section id="landing-section-TECH" className="scroll-mt-20 w-full bg-[#F7F5FE] py-12 lg:py-16">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-purple-200 text-[#6D28D9] text-[11px] font-bold tracking-wider uppercase">
              Công nghệ cốt lõi
            </span>
            <h2 className="text-2xl sm:text-[26px] font-extrabold text-[#1E1B4B] m-0">
              Ba nền tảng bảo mật giúp việc điểm danh minh bạch và tin cậy
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 uth-stagger items-stretch">
            {CORE_TECH_CARDS.map((card) => (
              <Tilt3DCard
                key={card.id}
                onClick={() => handleNavClick('SYSTEM')}
                maxTilt={7}
                glareColor="rgba(124, 58, 237, 0.14)"
                className="group h-full bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 shadow-[0_8px_24px_rgba(109,40,217,0.06)] hover:border-purple-200 hover:shadow-[0_18px_36px_rgba(109,40,217,0.12)] transition-[box-shadow,border-color] duration-200 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-[#F3EEFF] border border-[#E5DCFE] flex items-center justify-center shrink-0">
                    {card.icon}
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-[17px] font-extrabold text-[#1E1B4B] m-0 group-hover:text-[#6D28D9] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">{card.desc}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    {card.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-md bg-[#F5F3FF] text-[#5B21B6] text-[11.5px] font-semibold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="w-7 h-7 rounded-full bg-[#F3EEFF] group-hover:bg-[#6D28D9] text-[#6D28D9] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Tilt3DCard>
            ))}
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-white/95 border border-purple-100/90 shadow-[0_6px_22px_rgba(109,40,217,0.04)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-[18px] font-extrabold text-[#1E1B4B] m-0">Quy trình hoạt động</h3>
                <div className="w-11 h-1 rounded-full bg-[#6D28D9] mt-1.5" />
              </div>
              <span className="text-[13px] font-medium text-slate-500">
                4 bước khép kín từ lúc mở lớp đến khi lưu báo cáo
              </span>
            </div>

            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              {OVERVIEW_STEPS.map((step, idx) => (
                <Fragment key={step.id}>
                  <div className="flex-1 bg-[#FAF8FF] hover:bg-[#F3EEFF]/60 transition-colors rounded-xl border border-purple-100 p-4 flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] border border-purple-200/60 flex items-center justify-center shrink-0">
                      {step.icon}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[10.5px] font-mono font-bold text-[#6D28D9] uppercase tracking-wider">
                        {step.stepNum}
                      </div>
                      <div className="text-[13.5px] font-bold text-[#1E1B4B] truncate">
                        {step.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{step.sub}</div>
                    </div>
                  </div>
                  {idx < OVERVIEW_STEPS.length - 1 && (
                    <ArrowRight className="hidden lg:block w-4 h-4 text-[#7C3AED] shrink-0" />
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 4. HAI PHÂN HỆ NGHIỆP VỤ: GIẢNG VIÊN & QUẢN TRỊ VIÊN ==================== */}
      <section
        id="landing-section-SYSTEM"
        className="scroll-mt-20 py-12 lg:py-16 bg-white border-t border-purple-100"
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-9">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#F3EEFF] border border-[#E2D6FE] text-[#6D28D9] text-[11px] font-bold tracking-wider uppercase">
              Không gian làm việc
            </span>
            <h2 className="text-2xl sm:text-[26px] font-extrabold text-[#1E1B4B] m-0">
              Hai cổng làm việc tách biệt cho Giảng viên và Quản trị viên
            </h2>
            <p className="text-[14px] text-slate-600 m-0 leading-relaxed">
              Mỗi vai trò có giao diện riêng, phân quyền rõ ràng và tối ưu đúng thao tác hằng ngày.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7 items-stretch">
            {PORTAL_MODULES.map((mod) => (
              <Tilt3DCard
                key={mod.step}
                maxTilt={5}
                glareColor="rgba(99, 102, 241, 0.12)"
                className="h-full rounded-2xl bg-[#FAF8FF] border border-purple-100 shadow-[0_8px_24px_rgba(109,40,217,0.05)] hover:shadow-[0_18px_36px_rgba(109,40,217,0.11)] transition-shadow"
              >
                <div>
                  <div className={`h-1.5 w-full bg-gradient-to-r ${mod.barColor}`} />
                  <div className="p-6 sm:p-7 pb-3 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl bg-gradient-to-br ${mod.iconBg} flex items-center justify-center shadow-sm`}
                      >
                        {mod.icon}
                      </div>
                      <span className="px-3 py-1 rounded-full bg-white border border-purple-200/80 text-xs font-semibold text-slate-600">
                        {mod.badge}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-[#6D28D9] tracking-wider uppercase">
                        {mod.step} • {mod.role}
                      </div>
                      <h3 className="text-[19px] font-extrabold text-[#1E1B4B] m-0">{mod.title}</h3>
                    </div>

                    <div className="space-y-2.5 pt-0.5">
                      {mod.points.map((pt, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 text-[13.5px] sm:text-[14px] text-slate-700 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-1" />
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-4 border-t border-purple-100">
                  <button
                    type="button"
                    onClick={() => onOpenLogin && onOpenLogin(mod.loginRole)}
                    className="px-4.5 py-2.5 rounded-xl bg-white hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white border border-purple-200 hover:border-[#6D28D9] text-[13.5px] font-bold cursor-pointer inline-flex items-center gap-2 transition-colors shadow-2xs"
                  >
                    <span>{mod.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 5. KẾT QUẢ THỰC NGHIỆM & 4 LỚP PHÒNG VỆ SOC IDS ==================== */}
      <section
        id="landing-section-RESULTS"
        className="scroll-mt-20 py-12 lg:py-16 bg-[#F7F5FE] border-t border-purple-100"
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-purple-200 text-[#6D28D9] text-[11px] font-bold tracking-wider uppercase">
              Hiệu quả &amp; Bảo mật
            </span>
            <h2 className="text-2xl sm:text-[26px] font-extrabold text-[#1E1B4B] m-0">
              Vận hành nhanh, tiết kiệm và tự động ngăn chặn gian lận
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 uth-stagger">
            {RESULT_METRICS.map((m, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-purple-100 shadow-[0_6px_20px_rgba(109,40,217,0.04)] uth-card-lift text-center space-y-1"
              >
                <div className="text-2xl sm:text-[28px] font-black text-[#6D28D9] tabular-nums">
                  {idx === 0 ? (
                    <AnimatedNumber value={96.4} from={80} decimals={1} suffix="%" />
                  ) : idx === 2 ? (
                    <AnimatedNumber value={100} from={80} suffix="%" />
                  ) : idx === 3 ? (
                    <AnimatedNumber value={12548} from={12000} suffix="+" />
                  ) : (
                    m.value
                  )}
                </div>
                <div className="text-[14px] font-bold text-[#1E1B4B]">{m.label}</div>
                <div className="text-xs text-slate-500">{m.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
            {DEFENSE_SCENARIOS.map((sc) => (
              <div
                key={sc.code}
                className="p-5 rounded-2xl bg-white border border-rose-200/80 shadow-2xs uth-card-lift space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold tracking-wide text-rose-600">{sc.code}</span>
                  <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                </div>
                <h4 className="text-[14px] font-bold text-[#1E1B4B] m-0">{sc.title}</h4>
                <p className="text-[12.5px] text-slate-600 m-0 leading-relaxed">{sc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 6. ĐƠN VỊ VẬN HÀNH & CTA CUỐI TRANG ==================== */}
      <section
        id="landing-section-TEAM"
        className="scroll-mt-20 py-12 lg:py-15 bg-white border-t border-purple-100"
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#F3EEFF] border border-[#E2D6FE] text-[#6D28D9] text-[11px] font-bold tracking-wider uppercase">
              Đơn vị Chủ trì &amp; Vận hành
            </span>
            <h2 className="text-2xl sm:text-[26px] font-extrabold text-[#1E1B4B] m-0">
              Trường Đại học Giao thông Vận tải TP.HCM (UTH)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
            <div className="p-5 rounded-2xl bg-[#FAF8FF] border border-purple-100 uth-card-lift space-y-1.5">
              <div className="text-[11px] font-bold text-[#6D28D9] uppercase tracking-wider">
                Đơn vị chủ trì
              </div>
              <div className="text-[15.5px] font-extrabold text-[#1E1B4B]">
                Khoa Công nghệ Thông tin – UTH
              </div>
              <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">
                Trường Đại học Giao thông Vận tải TP.HCM — Triển khai hạ tầng xác thực số học thuật.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF8FF] border border-purple-100 uth-card-lift space-y-1.5">
              <div className="text-[11px] font-bold text-[#2563EB] uppercase tracking-wider">
                Cổng Điều hành Giảng viên
              </div>
              <div className="text-[15.5px] font-extrabold text-[#1E1B4B]">TS. Nguyễn Thị Mai</div>
              <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">
                Điều hành lớp học, giám sát phiên QR động, bản đồ GPS Radar và cấp chứng chỉ số môn học.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF8FF] border border-purple-100 uth-card-lift space-y-1.5">
              <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                Cổng Quản trị Hệ thống
              </div>
              <div className="text-[15.5px] font-extrabold text-[#1E1B4B]">
                Ban Quản trị UTH-TrustID
              </div>
              <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">
                Quản trị định danh W3C DID, chính sách WebAuthn, Merkle Tree Blockchain và giám sát SOC.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#7C3AED] text-white shadow-lg shadow-purple-500/20 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <h3 className="text-lg sm:text-xl font-extrabold m-0">
                Sẵn sàng trải nghiệm UTH-TrustID?
              </h3>
              <p className="text-[13.5px] text-purple-100 m-0">
                Đăng nhập bằng tài khoản cán bộ hoặc giảng viên UTH để bắt đầu quản lý lớp học và điểm danh ngay.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-[13.5px] font-semibold no-underline inline-flex items-center gap-2 transition-colors"
              >
                <GitHubIcon className="w-4 h-4" />
                <span>Xem GitHub</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-purple-50 text-[#5B21B6] text-[13.5px] font-extrabold border-none cursor-pointer inline-flex items-center gap-2 shadow-sm transition-transform hover:-translate-y-px"
              >
                <span>Đăng nhập ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER GỌN ĐẸP ==================== */}
      <footer className="w-full bg-[#F7F5FE] border-t border-purple-100 py-5">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-[13px] text-slate-600">
          <div className="flex items-center gap-3">
            <img src="/uth-logo.png" alt="UTH" className="h-6 w-auto object-contain block" />
            <span className="text-slate-300">|</span>
            <span>© 2026 UTH-TrustID • Cổng Giảng viên &amp; Quản trị viên UTH</span>
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('HOME')}
            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F3EEFF] text-[#6D28D9] text-xs font-bold border border-purple-200 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Lên đầu trang</span>
          </button>
        </div>
      </footer>

      {/* ==================== MODAL XEM QUY TRÌNH VẬN HÀNH (ANIMATE UI SPRING DIALOG + DISMISS EXIT) ==================== */}
      <AnimatedModal
        open={showIntroModal}
        onClose={() => setShowIntroModal(false)}
        maxWidthClass="max-w-xl"
      >
        <div className="w-full rounded-2xl bg-white border border-purple-100 p-6 shadow-2xl space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3.5">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F3EEFF] text-[#6D28D9] text-[11px] font-bold">
                QUY TRÌNH VẬN HÀNH TẠI LỚP
              </span>
              <h3 className="text-lg font-extrabold text-[#1E1B4B] mt-1.5 mb-0">
                4 bước điểm danh và xác thực tự động tại UTH
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowIntroModal(false)}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-purple-100 relative">
            <img
              src="/uth-campus-banner.jpg"
              alt="UTH Campus"
              className="w-full h-36 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B4B]/80 via-transparent to-transparent flex items-end p-3.5">
              <div className="text-white text-xs font-semibold">
                Cổng Điều hành Giảng viên &amp; Quản trị viên — ĐH Giao thông Vận tải TP.HCM
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {OVERVIEW_STEPS.map((st, idx) => (
              <div
                key={st.id}
                className="p-3 rounded-xl bg-[#FAF8FF] border border-purple-100 flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-[#6D28D9] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#1E1B4B] truncate">{st.title}</div>
                  <div className="text-[11.5px] text-slate-500 truncate">{st.sub}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowIntroModal(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-semibold border-none cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => {
                setShowIntroModal(false);
                if (onOpenLogin) onOpenLogin('FACULTY');
              }}
              className="px-4.5 py-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white text-[13px] font-bold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
            >
              <span>Mở cổng hệ thống</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </AnimatedModal>
    </div>
  );
}
