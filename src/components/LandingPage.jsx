import React, { useState, useEffect, Fragment } from 'react';
import {
  SlidingIndicator,
  AnimatedModal,
  AnimatedNumber,
  Tilt3DCard,
  RevealSection,
  Hero3DShowcase
} from './AnimatePrimitives';
import {
  ArrowRight,
  ArrowUp,
  Play,
  Layers,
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
  GraduationCap,
  MapPin,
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
  { id: 'TECH', label: 'Nền tảng số' },
  { id: 'SYSTEM', label: 'Cổng học vụ' },
  { id: 'RESULTS', label: 'Hiệu quả' },
  { id: 'TEAM', label: 'Đơn vị' }
];

const CORE_TECH_CARDS = [
  {
    id: 'W3C_DID',
    title: 'Định danh số học thuật',
    desc: 'Cấp phát và quản lý danh tính số theo chuẩn W3C DID, đồng bộ hồ sơ giảng viên, sinh viên và chứng nhận môn học toàn trường.',
    tags: ['W3C DID 1.0', 'Chứng chỉ VC'],
    topBar: 'bg-[#1E3A5F]',
    iconBg: 'bg-[#1E3A5F]/10 border-[#1E3A5F]/20 text-[#1E3A5F]',
    icon: <IdCard className="w-6 h-6" />
  },
  {
    id: 'WEBAUTHN',
    title: 'Xác thực không mật khẩu',
    desc: 'Đăng nhập và xác nhận hiện diện bằng sinh trắc học (Passkey), gắn liền thiết bị cá nhân nhằm loại bỏ hoàn toàn điểm danh hộ.',
    tags: ['FIDO2 Passkey', 'Khóa thiết bị'],
    topBar: 'bg-[#2563EB]',
    iconBg: 'bg-blue-50 border-blue-200 text-[#2563EB]',
    icon: <Fingerprint className="w-6 h-6" />
  },
  {
    id: 'MERKLE',
    title: 'Lưu vết toàn vẹn Merkle Tree',
    desc: 'Tổng hợp dữ liệu điểm danh mỗi buổi học thành mã băm duy nhất trên chuỗi khối, dễ dàng kiểm toán và chống chỉnh sửa.',
    tags: ['Keccak256', 'Bằng chứng số'],
    topBar: 'bg-[#0D9488]',
    iconBg: 'bg-teal-50 border-teal-200 text-[#0D9488]',
    icon: <GitBranch className="w-6 h-6" />
  }
];

const OVERVIEW_STEPS = [
  {
    id: 'st-1',
    stepNum: 'Bước 01',
    title: 'Mở phiên điểm danh',
    sub: 'Tạo mã QR tự động đổi mới liên tục',
    icon: <QrCode className="w-5 h-5 text-[#1E3A5F]" />
  },
  {
    id: 'st-2',
    stepNum: 'Bước 02',
    title: 'Xác thực tại lớp',
    sub: 'Kiểm tra chữ ký số & vị trí phòng học',
    icon: <Fingerprint className="w-5 h-5 text-[#2563EB]" />
  },
  {
    id: 'st-3',
    stepNum: 'Bước 03',
    title: 'Kiểm chứng toàn vẹn',
    sub: 'Gom nhóm dữ liệu bằng cây băm Merkle',
    icon: <Layers className="w-5 h-5 text-[#0D9488]" />
  },
  {
    id: 'st-4',
    stepNum: 'Bước 04',
    title: 'Cấp chứng nhận & báo cáo',
    sub: 'Lưu chứng chỉ số & xuất sổ điểm Excel',
    icon: <Database className="w-5 h-5 text-[#B45309]" />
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
    barColor: 'bg-[#1E3A5F]',
    iconBg: 'bg-[#1E3A5F]',
    btnClass: 'bg-[#1E3A5F] hover:bg-[#162C4A] text-white',
    points: [
      'Quản lý danh sách học phần, mở mã QR điểm danh đổi tự động và trình chiếu toàn màn hình trên giảng đường.',
      'Theo dõi vị trí điểm danh trong phạm vi phòng học và kiểm tra nhanh ngẫu nhiên 60 giây khi cần hậu kiểm.',
      'Cấp chứng chỉ chuyên cần cho sinh viên và xuất sổ điểm chuyên cần ra tệp Excel (.xlsx) chuẩn khảo thí.'
    ]
  },
  {
    step: '02',
    role: 'DÀNH CHO QUẢN TRỊ ĐÀO TẠO',
    title: 'Cổng Quản trị Đào tạo',
    badge: '10 Phân hệ quản trị',
    loginRole: 'ADMIN',
    ctaLabel: 'Vào Cổng Quản trị',
    icon: <Building2 className="w-5 h-5 text-white" />,
    barColor: 'bg-[#0D9488]',
    iconBg: 'bg-[#0D9488]',
    btnClass: 'bg-[#0D9488] hover:bg-teal-700 text-white',
    points: [
      'Quản lý tài khoản cán bộ, giảng viên, sinh viên và cấp phát định danh số (DID) tập trung toàn trường.',
      'Tổng hợp cây băm Merkle Tree và lưu dấu toàn vẹn dữ liệu điểm danh lên mạng chuỗi khối.',
      'Thiết lập quy định bảo mật Passkey, thu hồi khóa khẩn cấp và theo dõi nhật ký kiểm toán học vụ.'
    ]
  }
];

const RESULT_METRICS = [
  { value: '12.548+', label: 'Sinh viên & Giảng viên', sub: 'Định danh số đã cấp phát' },
  { value: '96,4%', label: 'Tiết kiệm chi phí lưu trữ', sub: 'So với ghi lẻ từng bản ghi' },
  { value: '100%', label: 'Ngăn chặn gian lận QR', sub: 'Tự động từ chối mã quá hạn' },
  { value: '< 2 ms', label: 'Tốc độ đối chiếu dữ liệu', sub: 'Kiểm chứng theo thời gian thực' }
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
      const scrollMid = window.scrollY + 240;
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
      className="min-h-screen w-full bg-[#F8FAFC] text-[#0F172A] font-sans overflow-x-clip relative flex flex-col antialiased"
    >
      {/* ==================== 0. THANH HỌC VỤ TRÊN CÙNG (INSTITUTIONAL UTILITY BAR) ==================== */}
      <div className="w-full bg-[#1E3A5F] text-white/95 text-[12px] border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <GraduationCap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="font-medium truncate">
              Trường Đại học Giao thông Vận tải TP.HCM (UTH) • Năm học 2026–2027 (Học kỳ I)
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-4 shrink-0 font-medium">
            <button
              type="button"
              onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
              className="bg-transparent border-none text-white/90 hover:text-amber-300 cursor-pointer text-[12px] p-0 transition-colors"
            >
              Cổng Giảng viên
            </button>
            <span className="text-white/30">|</span>
            <button
              type="button"
              onClick={() => onOpenLogin && onOpenLogin('ADMIN')}
              className="bg-transparent border-none text-white/90 hover:text-amber-300 cursor-pointer text-[12px] p-0 transition-colors"
            >
              Cổng Quản trị
            </button>
          </div>
        </div>
      </div>

      {/* ==================== 1. STICKY NAVBAR CHUẨN ĐẠI HỌC (64PX) ==================== */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-5">
          <button
            type="button"
            onClick={() => handleNavClick('HOME')}
            className="flex items-center bg-transparent border-none cursor-pointer p-0 shrink-0"
            aria-label="UTH-TrustID Trang chủ"
          >
            <img
              src="/uth-logo.png"
              alt="UTH - University of Transport Ho Chi Minh City"
              className="h-8 w-auto object-contain block"
            />
          </button>

          <nav className="hidden lg:flex items-center gap-8" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-2 text-[14px] font-semibold bg-transparent border-none cursor-pointer transition-colors ${
                    isActive ? 'text-[#1E3A5F]' : 'text-slate-600 hover:text-[#1E3A5F]'
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                  {isActive && (
                    <SlidingIndicator
                      layoutId="landing-nav-underline"
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#1E3A5F]"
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
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] border border-slate-300 text-[#1E3A5F] text-[13px] font-semibold no-underline transition-colors"
            >
              <GitHubIcon className="w-3.5 h-3.5" />
              <span>Mã nguồn</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>

            <button
              type="button"
              onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
              className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C4A] text-white text-[13.5px] font-semibold border-none shadow-xs cursor-pointer inline-flex items-center gap-1.5 transition-all duration-150 hover:-translate-y-px active:scale-[0.985]"
            >
              <span>Đăng nhập Cổng</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ==================== 2. HERO BANNER HỌC THUẬT TRÊN NỀN ẢNH TRƯỜNG UTH ==================== */}
      <section className="relative overflow-hidden bg-[#F8FAFC] border-b border-slate-200/80">
        <img
          src="/uth-campus-banner.jpg"
          alt="Trường Đại học Giao thông Vận tải TP.HCM (UTH)"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-[center_38%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF9F6]/96 via-white/88 to-white/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/75 to-transparent"
        />

        <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12 uth-page-enter">
          {/* Cột Trái (6 cột) */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-white/95 border border-amber-300/80 text-[#1E3A5F] text-xs font-semibold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#B45309]" />
              <span>Học kỳ I • 2026–2027 • Khoa Công nghệ Thông tin</span>
            </div>

            <div className="space-y-2.5">
              <h1 className="font-academic text-4xl sm:text-[46px] xl:text-[54px] font-bold leading-[1.08] m-0 text-[#1E3A5F]">
                UTH-TrustID
              </h1>
              <p className="text-[17px] sm:text-[19px] font-bold text-[#0F172A] m-0 leading-snug max-w-[510px]">
                Hệ thống Định danh Số &amp; Điểm danh Giảng đường Đại học
              </p>
            </div>

            <p className="text-[14.5px] sm:text-[15px] text-slate-700 leading-[1.7] m-0 max-w-[520px]">
              Giải pháp hỗ trợ Giảng viên và Nhà trường quản lý chuyên cần chính xác, minh bạch dựa trên định danh chuẩn <strong className="text-[#1E3A5F]">W3C DID</strong>, xác thực sinh trắc học <strong className="text-[#1E3A5F]">Passkey</strong> và lưu vết toàn vẹn <strong className="text-[#1E3A5F]">Merkle Tree</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
                className="group px-5 py-3 rounded-lg bg-[#1E3A5F] hover:bg-[#162C4A] text-white text-[14px] font-semibold border-none shadow-sm cursor-pointer transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] inline-flex items-center gap-2"
              >
                <span>Vào Cổng Giảng viên</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowIntroModal(true)}
                className="px-4.5 py-3 rounded-lg bg-white/95 hover:bg-white text-[#1E3A5F] text-[14px] font-semibold border border-slate-300 shadow-2xs cursor-pointer transition-colors inline-flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5 text-[#2563EB] fill-current" />
                <span>Xem quy trình 4 bước</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-[13px] font-semibold text-[#1E3A5F]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
                <span>Chính xác &amp; Minh bạch</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
                <span>Chống điểm danh hộ</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
                <span>Xuất sổ điểm Excel</span>
              </span>
            </div>
          </div>

          {/* Cột Phải (6 cột): Sân khấu Kính Mờ 3D + Tòa nhà UTH Isometric */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <Hero3DShowcase onOpenLogin={onOpenLogin} />
          </div>
        </div>
      </section>

      {/* ==================== 2.5 DẢI THỐNG KÊ HỌC VỤ (ACADEMIC TRUST STRIP) ==================== */}
      <section className="w-full bg-white border-b border-slate-200/90">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
          {RESULT_METRICS.map((m, idx) => (
            <div key={idx} className={`text-center space-y-1 ${idx >= 2 ? 'pt-4 lg:pt-0' : ''} lg:px-4`}>
              <div className="text-2xl sm:text-[28px] font-bold text-[#1E3A5F] tabular-nums">
                {idx === 0 ? (
                  <AnimatedNumber value={12548} from={12000} suffix="+" />
                ) : idx === 1 ? (
                  <AnimatedNumber value={96.4} from={80} decimals={1} suffix="%" />
                ) : idx === 2 ? (
                  <AnimatedNumber value={100} from={80} suffix="%" />
                ) : (
                  m.value
                )}
              </div>
              <div className="text-[13.5px] font-semibold text-[#0F172A]">{m.label}</div>
              <div className="text-xs text-slate-500">{m.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== 3. BA TRỤ CỘT NỀN TẢNG GIÁO DỤC & QUY TRÌNH ==================== */}
      <section id="landing-section-TECH" className="scroll-mt-20 w-full bg-[#F8FAFC] py-12 lg:py-16">
        <RevealSection className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl mx-auto text-center space-y-2.5">
            <span className="inline-block px-3.5 py-1 rounded-md bg-white border border-slate-200 text-[#B45309] text-[11px] font-bold tracking-wider uppercase">
              Nền tảng Công nghệ Giáo dục
            </span>
            <h2 className="font-academic text-2xl sm:text-[30px] font-bold text-[#1E3A5F] m-0 leading-snug">
              Ba trụ cột bảo mật phục vụ đào tạo và khảo thí minh bạch
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 items-stretch">
            {CORE_TECH_CARDS.map((card) => (
              <Tilt3DCard
                key={card.id}
                onClick={() => handleNavClick('SYSTEM')}
                maxTilt={5}
                glareColor="rgba(30, 58, 95, 0.08)"
                className="group h-full bg-white rounded-xl border border-slate-200 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_12px_28px_rgba(30,58,95,0.1)] transition-[box-shadow,border-color] duration-200 cursor-pointer"
              >
                <div className={`h-[3px] w-full ${card.topBar}`} />
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 ${card.iconBg}`}>
                      {card.icon}
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-[17px] font-bold text-[#1E3A5F] m-0 group-hover:text-[#2563EB] transition-colors">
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
                          className="px-2.5 py-0.5 rounded-md bg-[#F1F5F9] text-[#1E3A5F] text-[11.5px] font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span className="w-7 h-7 rounded-lg bg-[#F1F5F9] group-hover:bg-[#1E3A5F] text-[#1E3A5F] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Tilt3DCard>
            ))}
          </div>

          <div className="p-5 sm:p-6 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-academic text-[20px] font-bold text-[#1E3A5F] m-0">
                  Quy trình một buổi học tại giảng đường
                </h3>
                <div className="w-12 h-[3px] rounded-full bg-[#B45309] mt-1.5" />
              </div>
              <span className="text-[13px] font-medium text-slate-500">
                4 bước khép kín từ lúc mở lớp đến khi xuất sổ điểm Excel
              </span>
            </div>

            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              {OVERVIEW_STEPS.map((step, idx) => (
                <Fragment key={step.id}>
                  <div className="flex-1 bg-[#F8FAFC] hover:bg-[#F1F5F9] transition-colors rounded-xl border border-slate-200 p-4 flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {step.icon}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[10.5px] font-mono font-bold text-[#B45309] uppercase tracking-wider">
                        {step.stepNum}
                      </div>
                      <div className="text-[13.5px] font-bold text-[#0F172A] truncate">
                        {step.title}
                      </div>
                      <div className="text-xs text-slate-600 truncate">{step.sub}</div>
                    </div>
                  </div>
                  {idx < OVERVIEW_STEPS.length - 1 && (
                    <ArrowRight className="hidden lg:block w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* ==================== 4. HAI CỔNG HỌC VỤ: GIẢNG VIÊN & QUẢN TRỊ ĐÀO TẠO ==================== */}
      <section
        id="landing-section-SYSTEM"
        className="scroll-mt-20 py-12 lg:py-16 bg-white border-t border-slate-200/80"
      >
        <RevealSection className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-9">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-md bg-[#F1F5F9] border border-slate-200 text-[#1E3A5F] text-[11px] font-bold tracking-wider uppercase">
              Cổng Học vụ Chuyên biệt
            </span>
            <h2 className="font-academic text-2xl sm:text-[30px] font-bold text-[#1E3A5F] m-0">
              Hai không gian làm việc tách bạch cho Giảng viên và Quản trị Đào tạo
            </h2>
            <p className="text-[14px] text-slate-600 m-0 leading-relaxed">
              Phân quyền rõ ràng, tối ưu thao tác điểm danh, cấp chứng nhận học phần và quản lý định danh toàn trường.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7 items-stretch">
            {PORTAL_MODULES.map((mod) => (
              <Tilt3DCard
                key={mod.step}
                maxTilt={4}
                glareColor="rgba(30, 58, 95, 0.08)"
                className="h-full rounded-xl bg-[#F8FAFC] border border-slate-200 shadow-2xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className={`h-1.5 w-full ${mod.barColor}`} />
                  <div className="p-6 sm:p-7 pb-3 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className={`w-11 h-11 rounded-lg ${mod.iconBg} flex items-center justify-center shadow-xs`}>
                        {mod.icon}
                      </div>
                      <span className="px-3 py-1 rounded-md bg-white border border-slate-200 text-xs font-semibold text-[#1E3A5F]">
                        {mod.badge}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-[#B45309] tracking-wider uppercase">
                        {mod.step} • {mod.role}
                      </div>
                      <h3 className="font-academic text-[21px] font-bold text-[#1E3A5F] m-0">{mod.title}</h3>
                    </div>

                    <div className="space-y-2.5 pt-0.5">
                      {mod.points.map((pt, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 text-[13.5px] sm:text-[14px] text-slate-700 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-1" />
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-4 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => onOpenLogin && onOpenLogin(mod.loginRole)}
                    className={`px-4.5 py-2.5 rounded-lg border-none text-[13.5px] font-semibold cursor-pointer inline-flex items-center gap-2 transition-colors shadow-xs ${mod.btnClass}`}
                  >
                    <span>{mod.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Tilt3DCard>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* ==================== 5. 4 LỚP PHÒNG VỆ CHỐNG GIAN LẬN HỌC VỤ ==================== */}
      <section
        id="landing-section-RESULTS"
        className="scroll-mt-20 py-12 lg:py-16 bg-[#F8FAFC] border-t border-slate-200/80"
      >
        <RevealSection className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-md bg-white border border-slate-200 text-[#B45309] text-[11px] font-bold tracking-wider uppercase">
              Đảm bảo Liêm chính Học thuật
            </span>
            <h2 className="font-academic text-2xl sm:text-[30px] font-bold text-[#1E3A5F] m-0">
              4 cơ chế tự động ngăn chặn gian lận điểm danh tại lớp
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
            {DEFENSE_SCENARIOS.map((sc) => (
              <div
                key={sc.code}
                className="p-5 rounded-xl bg-white border border-slate-200 border-t-[3px] border-t-[#B45309] shadow-2xs uth-card-lift space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold tracking-wide text-[#B45309]">{sc.code}</span>
                  <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0" />
                </div>
                <h4 className="text-[14.5px] font-bold text-[#1E3A5F] m-0">{sc.title}</h4>
                <p className="text-[13px] text-slate-600 m-0 leading-relaxed">{sc.desc}</p>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* ==================== 6. ĐƠN VỊ VẬN HÀNH & CTA ĐẠI HỌC ==================== */}
      <section
        id="landing-section-TEAM"
        className="scroll-mt-20 py-12 lg:py-16 bg-white border-t border-slate-200/80"
      >
        <RevealSection className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="inline-block px-3.5 py-1 rounded-md bg-[#F1F5F9] border border-slate-200 text-[#1E3A5F] text-[11px] font-bold tracking-wider uppercase">
              Đơn vị Chủ trì &amp; Vận hành
            </span>
            <h2 className="font-academic text-2xl sm:text-[30px] font-bold text-[#1E3A5F] m-0">
              Trường Đại học Giao thông Vận tải TP.HCM (UTH)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
            <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 uth-card-lift space-y-1.5">
              <div className="text-[11px] font-bold text-[#1E3A5F] uppercase tracking-wider">
                Đơn vị chủ trì
              </div>
              <div className="text-[15.5px] font-bold text-[#0F172A]">
                Khoa Công nghệ Thông tin – UTH
              </div>
              <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">
                Triển khai hạ tầng định danh số và xác thực hiện diện phòng học cho đội ngũ giảng dạy.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 uth-card-lift space-y-1.5">
              <div className="text-[11px] font-bold text-[#2563EB] uppercase tracking-wider">
                Cổng Giảng viên
              </div>
              <div className="text-[15.5px] font-bold text-[#0F172A]">TS. Nguyễn Thị Mai</div>
              <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">
                Điều hành học phần, giám sát phiên QR động, bản đồ GPS phòng học và cấp chứng chỉ chuyên cần.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 uth-card-lift space-y-1.5">
              <div className="text-[11px] font-bold text-[#0D9488] uppercase tracking-wider">
                Cổng Quản trị Đào tạo
              </div>
              <div className="text-[15.5px] font-bold text-[#0F172A]">
                Ban Quản trị Hệ thống UTH
              </div>
              <p className="text-[13.5px] text-slate-600 m-0 leading-relaxed">
                Quản trị định danh W3C DID, chính sách WebAuthn, Merkle Tree và nhật ký kiểm toán.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 rounded-xl bg-[#1E3A5F] text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-6 border-b-4 border-[#B45309]">
            <div className="space-y-1.5 text-center md:text-left">
              <h3 className="font-academic text-xl sm:text-2xl font-bold m-0 text-white">
                Sẵn sàng mở phiên điểm danh cho học kỳ mới?
              </h3>
              <p className="text-[13.5px] text-slate-200 m-0">
                Đăng nhập bằng tài khoản cán bộ hoặc giảng viên UTH để quản lý lớp học và xuất báo cáo chuyên cần ngay.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white text-[13.5px] font-semibold no-underline inline-flex items-center gap-2 transition-colors"
              >
                <GitHubIcon className="w-4 h-4" />
                <span>Xem mã nguồn</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenLogin && onOpenLogin('FACULTY')}
                className="px-5 py-2.5 rounded-lg bg-white hover:bg-slate-100 text-[#1E3A5F] text-[13.5px] font-bold border-none cursor-pointer inline-flex items-center gap-2 shadow-sm transition-transform hover:-translate-y-px"
              >
                <span>Đăng nhập ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* ==================== FOOTER ĐẠI HỌC CHUẨN MỰC ==================== */}
      <footer className="w-full bg-[#F8FAFC] border-t border-slate-200 py-7">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-[13px] text-slate-600">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <img src="/uth-logo.png" alt="UTH" className="h-6 w-auto object-contain block" />
              <span className="text-slate-300">|</span>
              <span className="font-semibold text-[#1E3A5F]">
                Khoa Công nghệ Thông tin – Trường ĐH Giao thông Vận tải TP.HCM
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#1E3A5F]" />
                Số 2 Võ Oanh, P.25, Q. Bình Thạnh, TP.HCM
              </span>
              <span>•</span>
              <span>Năm học 2026–2027</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('HOME')}
            className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#F1F5F9] text-[#1E3A5F] text-xs font-semibold border border-slate-300 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition-colors shrink-0"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Lên đầu trang</span>
          </button>
        </div>
      </footer>

      {/* ==================== MODAL XEM QUY TRÌNH VẬN HÀNH ==================== */}
      <AnimatedModal
        open={showIntroModal}
        onClose={() => setShowIntroModal(false)}
        maxWidthClass="max-w-xl"
      >
        <div className="w-full rounded-xl bg-white border border-slate-200 p-6 shadow-2xl space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3.5">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[#B45309] text-[11px] font-bold">
                QUY TRÌNH VẬN HÀNH TẠI LỚP
              </span>
              <h3 className="font-academic text-xl font-bold text-[#1E3A5F] mt-1.5 mb-0">
                4 bước điểm danh và xác thực tự động tại UTH
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowIntroModal(false)}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer"
              aria-label="Đóng hộp thoại"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 relative aspect-[16/7]">
            <img
              src="/uth-campus-banner.jpg"
              alt="UTH Campus"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E3A5F]/85 via-transparent to-transparent flex items-end p-3.5">
              <div className="text-white text-xs font-semibold">
                Cổng Giảng viên &amp; Quản trị Đào tạo — ĐH Giao thông Vận tải TP.HCM
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {OVERVIEW_STEPS.map((st, idx) => (
              <div
                key={st.id}
                className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-[#1E3A5F] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#0F172A] truncate">{st.title}</div>
                  <div className="text-[11.5px] text-slate-600 truncate">{st.sub}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowIntroModal(false)}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-semibold border-none cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => {
                setShowIntroModal(false);
                if (onOpenLogin) onOpenLogin('FACULTY');
              }}
              className="px-4.5 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#162C4A] text-white text-[13px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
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
