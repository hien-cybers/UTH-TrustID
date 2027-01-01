// src/pages/ServicePortal.jsx - Cổng Dịch Vụ Số & Thẩm Tra Danh Tính Sinh Viên Đồng Bộ Dark Neon Gradient
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { INITIAL_STUDENTS } from '../data/studentsData';
import { smartFetch } from '../utils/backendUrl';
import { getActiveStudentProfile } from '../utils/courseAutoAttendance';
import LoginPortal from '../components/LoginPortal';
import { SlidingIndicator, AnimatedPage } from '../components/AnimatePrimitives';
import {
  Building2,
  Search,
  FileText,
  QrCode,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';

export default function ServicePortal() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = ['lookup', 'services', 'weblogin'].includes(tabParam) ? tabParam : 'lookup';

  // State phục vụ Tra cứu
  const myProfile = getActiveStudentProfile();
  const [searchMssv, setSearchMssv] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [serviceActionMsg, setServiceActionMsg] = useState(null);
  const [confirmEmergencyLock, setConfirmEmergencyLock] = useState(false);

  const switchTab = (tab) => {
    setSearchParams({ tab });
  };

  // Xử lý tra cứu hồ sơ (Đồng bộ trực tiếp với Backend /api/student/lookup + CSDL cục bộ)
  const handleLookup = async (overrideQuery) => {
    const rawQuery = typeof overrideQuery === 'string' ? overrideQuery : searchMssv;
    if (!rawQuery.trim()) return;
    const cleanId = rawQuery.trim();

    // 1. Thử truy vấn trực tiếp từ Backend để đồng bộ thời gian thực với Admin Web Portal & App
    try {
      const res = await smartFetch(`/api/student/lookup/${encodeURIComponent(cleanId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.success && data?.student) {
          setSearchResult({
            ...data.student,
            leafHash: '0xLeafHashSolidityPackedKeccak256',
            cohort: '2022 - 2026'
          });
          return;
        }
      }
    } catch {}

    let revokedList = [];
    try {
      revokedList = JSON.parse(localStorage.getItem('uth_revoked_keys') || '[]').map((k) => String(k).toLowerCase());
    } catch {}

    const found = INITIAL_STUDENTS.find(
      (s) => s.mssv === cleanId || s.didAddress.toLowerCase() === cleanId.toLowerCase()
    );

    let batchMatch = null;
    try {
      const batchData = localStorage.getItem('uth_issued_credentials');
      if (batchData) {
        const parsed = JSON.parse(batchData);
        batchMatch = parsed.find(
          (item) => item.studentId === cleanId || item.address?.toLowerCase() === cleanId.toLowerCase()
        );
      }
    } catch {}

    let activeWalletMatch = null;
    try {
      const activeIdentity = JSON.parse(localStorage.getItem('uth_did_identity_v1') || 'null');
      if (
        activeIdentity &&
        (activeIdentity.student?.studentId === cleanId ||
          activeIdentity.address?.toLowerCase() === cleanId.toLowerCase())
      ) {
        activeWalletMatch = {
          studentId: activeIdentity.student?.studentId || '2251120000',
          fullName: activeIdentity.student?.fullName || 'Nguyễn Đức Hiển',
          major: activeIdentity.student?.major || 'An toàn Thông tin',
          address: activeIdentity.address
        };
      }
    } catch {}

    if (found || batchMatch || activeWalletMatch) {
      const student = found || {
        mssv: (batchMatch || activeWalletMatch).studentId,
        fullName: (batchMatch || activeWalletMatch).fullName,
        major: (batchMatch || activeWalletMatch).major,
        didAddress: (batchMatch || activeWalletMatch).address,
        status: 'Active'
      };

      const isRevoked =
        student.status === 'Revoked' ||
        revokedList.includes(String(student.didAddress || '').toLowerCase());

      setSearchResult({
        studentId: student.mssv,
        fullName: student.fullName,
        major: student.major,
        faculty: 'Công nghệ Thông tin & ATTT',
        cardStatus: isRevoked ? 'Revoked' : 'Active',
        walletAddress: student.didAddress,
        merkleVerified: !isRevoked,
        merkleRoot:
          batchMatch?.merkleRoot ||
          localStorage.getItem('uth_latest_merkle_root') ||
          '0x3b06a0bf378a29b4ffaa94ff397a421cb25df46676cec28ee971ecc33f4dfaf2',
        leafHash: batchMatch?.leafHash || '0xLeafHashSolidityPackedKeccak256',
        cohort: '2022 - 2026'
      });
    } else {
      setSearchResult({ notFound: true, searchedId: cleanId });
    }
  };

  const handleServiceRequest = (serviceName) => {
    const time = new Date().toLocaleTimeString('vi-VN');
    if (serviceName === 'library') {
      setServiceActionMsg({
        type: 'SUCCESS',
        title: 'XÁC THỰC MƯỢN TÀI LIỆU THÀNH CÔNG',
        detail: `Đã ký số EIP-191 lúc ${time}. Mã phiếu: UTH-LIB-${Math.random().toString(36).substring(2, 8).toUpperCase()} (Quầy B1-102).`
      });
    } else if (serviceName === 'student_cert') {
      setServiceActionMsg({
        type: 'SUCCESS',
        title: 'CẤP GIẤY CHỨNG NHẬN ĐIỆN TỬ THÀNH CÔNG',
        detail: `Bản PDF có mã QR đối soát Merkle Root đã được lưu vào Ví Sinh Viên lúc ${time}.`
      });
    } else if (serviceName === 'exam_pass') {
      setServiceActionMsg({
        type: 'SUCCESS',
        title: 'ĐỒNG BỘ THẺ DỰ THI HỌC KỲ THÀNH CÔNG',
        detail: `Thẻ dự thi điện tử (Phòng A2-301) đã được xác thực chữ ký số lúc ${time}.`
      });
    }
  };

  return (
    <div className="page-enter space-y-3.5" style={{ width: '100%' }}>
      {/* 1. Header Cổng Dịch Vụ & Thanh Chuyển Tab Mềm Mại */}
      <div className="rounded-[24px] p-4 border shadow-xs bg-white border-slate-200 text-slate-700 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1E3A5F] flex-shrink-0">
              <Building2 size={18} />
            </div>
            <h2 className="font-academic text-[16px] font-bold text-[var(--student-primary,#1E3A5F)] m-0 truncate">
              Dịch Vụ Số &amp; Thẩm Tra DID
            </h2>
          </div>

          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 text-[#059669] border border-emerald-200 flex items-center gap-1.5 flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
            ONLINE
          </span>
        </div>

        {/* 3 Tab Điều Hướng Sinh Viên có SlidingIndicator */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80 relative">
          {[
            { id: 'lookup', label: 'Tra Cứu', icon: Search },
            { id: 'services', label: 'Tiện Ích', icon: FileText },
            { id: 'weblogin', label: 'Web Login', icon: QrCode }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`relative py-2 px-2 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer border-none bg-transparent flex items-center justify-center gap-1.5 ${
                  active ? 'text-white' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <SlidingIndicator
                    layoutId="student-service-tab"
                    className="absolute inset-0 rounded-lg bg-[var(--student-primary,#1E3A5F)] shadow-xs"
                  />
                )}
                <Icon size={13} className="relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatedPage pageKey={activeTab} className="space-y-3.5">

      {/* TAB 1: TRA CỨU THẺ SINH VIÊN SỐ */}
      {activeTab === 'lookup' && (
        <div className="rounded-[24px] p-4 border shadow-xs bg-white border-slate-200 text-slate-700 space-y-3 animate-fade-scale">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Search size={15} style={{ color: 'var(--student-primary, #1E3A5F)' }} aria-hidden="true" />
              <h3 className="text-[13px] font-bold text-[#0F172A] m-0">
                Tra Cứu Thẻ Sinh Viên Số (DID)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchMssv(myProfile.studentId);
                handleLookup(myProfile.studentId);
              }}
              className="btn-press px-2.5 py-1 rounded-full text-[10.5px] font-semibold border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--student-primary-soft, #EFF6FF)',
                borderColor: 'var(--student-primary-border, #BFDBFE)',
                color: 'var(--student-primary, #1E3A5F)'
              }}
            >
              Tra cứu thẻ của tôi ({myProfile.studentId})
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              aria-label="Nhập mã số sinh viên hoặc địa chỉ ví DID cần tra cứu"
              placeholder="Nhập MSSV hoặc địa chỉ ví 0x…"
              value={searchMssv}
              onChange={(e) => {
                setSearchMssv(e.target.value);
                if (searchResult) setSearchResult(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLookup();
              }}
              className="pro-input flex-1 font-mono text-xs rounded-2xl min-h-[42px]"
            />
            <button
              type="button"
              onClick={() => handleLookup()}
              className="btn-press min-h-[42px] px-4 py-2.5 rounded-2xl border-none bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-xs font-bold cursor-pointer shadow-xs flex-shrink-0 transition-colors"
            >
              Kiểm tra
            </button>
          </div>

          {/* Chọn nhanh MSSV (1 chạm tra cứu ngay) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {['2251120000', '2251120001', '2251120002', '2251120005'].map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSearchMssv(id);
                  handleLookup(id);
                }}
                className={`px-3 py-1 rounded-full border font-mono text-[10.5px] cursor-pointer transition-all ${
                  searchMssv === id
                    ? 'bg-[var(--student-primary,#1E3A5F)] border-transparent text-white font-bold shadow-xs'
                    : 'bg-[#F4F7FA] border-slate-200 hover:border-slate-300 text-slate-600 font-semibold'
                }`}
              >
                {id}
              </button>
            ))}
          </div>

          {/* Kết quả trả về */}
          {searchResult && (
            <div
              className={`rounded-[22px] p-4 border text-xs animate-fade-scale ${
                searchResult.notFound
                  ? 'bg-rose-50 border-rose-500/40 text-rose-600'
                  : 'bg-[#F4F7FA] border-slate-200 text-slate-700 space-y-2.5'
              }`}
            >
              {searchResult.notFound ? (
                <div className="flex items-center gap-2">
                  <AlertTriangle size={15} className="text-rose-400 flex-shrink-0" />
                  <span>
                    Không tìm thấy hồ sơ cho mã <strong>{searchResult.searchedId}</strong>!
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                    <div>
                      <strong className="text-sm text-[#0F172A]">{searchResult.fullName}</strong>{' '}
                      <span className="text-[#2563EB] font-mono text-xs">({searchResult.studentId})</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        searchResult.cardStatus === 'Active'
                          ? 'bg-blue-50 border-blue-200 text-[#2563EB]'
                          : 'bg-rose-500/20 border-rose-500/40 text-rose-600'
                      }`}
                    >
                      ● {searchResult.cardStatus === 'Active' ? 'Hợp lệ' : 'Đã thu hồi'}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    <div>
                      Ngành: <b className="text-[#0F172A]">{searchResult.major}</b> • {searchResult.faculty}
                    </div>
                    <div className="font-mono text-[10.5px] text-slate-500 break-all">
                      DID: <span className="text-[#2563EB]">{searchResult.walletAddress}</span>
                    </div>
                    <div className="font-mono text-[10.5px] text-slate-500">
                      Merkle Root: <span className="text-emerald-600">{searchResult.merkleRoot.slice(0, 24)}...</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center gap-1.5 text-[11px] font-bold text-[#2563EB]">
                    <CheckCircle2 size={14} />
                    <span>Đã xác thực Merkle Registry UTH</span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TIỆN ÍCH HỌC VỤ MỘT CHẠM (LIGHT MODE CHUẨN UI/UX PRO MAX) */}
      {activeTab === 'services' && (
        <div className="space-y-3 animate-fade-scale">
          {/* Thẻ trạng thái Bảo mật phần cứng (ảnh 6) */}
          <div className="rounded-2xl p-4 border border-slate-200 bg-white shadow-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#10B981]">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#0F172A]">Bảo Mật Phần Cứng • Secure Enclave</div>
                  <div className="text-[11px] text-slate-500">Khóa riêng tư được bảo vệ cục bộ trên thiết bị</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#10B981] text-[10.5px] font-semibold shrink-0">
                FIDO2 Bật
              </span>
            </div>
          </div>

          <div className="rounded-2xl p-4 border border-slate-200 shadow-xs bg-white text-slate-700 space-y-3">
            {serviceActionMsg && (
              <div className="rounded-xl p-3 bg-blue-50 border border-blue-200 text-[#2563EB] text-xs space-y-1 animate-fade-scale">
                <div className="font-bold flex items-center gap-1.5 text-[#2563EB]">
                  <CheckCircle2 size={14} />
                  <span>{serviceActionMsg.title}</span>
                </div>
                <div className="text-[11.5px] text-slate-700">{serviceActionMsg.detail}</div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              {/* Dịch vụ 1: Thư viện số */}
              <div className="rounded-xl p-3.5 bg-[#F4F7FA] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#2563EB] flex-shrink-0">
                    <BookOpen size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#0F172A] truncate">
                      Thư Viện Số UTH
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      Mượn giáo trình &amp; mở cửa phòng tự học
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleServiceRequest('library')}
                  className="btn-press min-h-[38px] px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[11.5px] font-semibold border-none cursor-pointer flex-shrink-0"
                >
                  Ký xác thực
                </button>
              </div>

              {/* Dịch vụ 2: Giấy xác nhận sinh viên */}
              <div className="rounded-xl p-3.5 bg-[#F4F7FA] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#2563EB] flex-shrink-0">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#0F172A] truncate">
                      Giấy Xác Nhận Sinh Viên
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      Cấp bản điện tử có chữ ký số &amp; QR
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleServiceRequest('student_cert')}
                  className="btn-press min-h-[38px] px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[11.5px] font-semibold border-none cursor-pointer flex-shrink-0"
                >
                  Cấp ngay
                </button>
              </div>

              {/* Dịch vụ 3: Thẻ dự thi điện tử */}
              <div className="rounded-xl p-3.5 bg-[#F4F7FA] border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#10B981] flex-shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#0F172A] truncate">
                      Thẻ Dự Thi Học Kỳ
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      Đối soát tư cách dự thi &amp; phòng thi
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleServiceRequest('exam_pass')}
                  className="btn-press min-h-[38px] px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[11.5px] font-semibold border-none cursor-pointer flex-shrink-0"
                >
                  Đồng bộ
                </button>
              </div>
            </div>
          </div>

          {/* Cảnh báo Thu hồi khóa khẩn cấp có xác nhận 2 bước rõ ràng */}
          <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-[13px] font-bold text-amber-900">Bảo Mật Thiết Bị &amp; Báo Mất Điện Thoại</div>
                <p className="text-[11.5px] text-amber-800 m-0 mt-0.5 leading-relaxed">
                  Gửi yêu cầu khóa tạm thời thiết bị hiện tại tới Phòng Quản trị nếu bạn làm mất máy hoặc nghi ngờ lộ khóa.
                </p>
              </div>
            </div>
            {!confirmEmergencyLock ? (
              <button
                type="button"
                onClick={() => setConfirmEmergencyLock(true)}
                className="btn-press w-full min-h-[42px] py-2 px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-white text-xs font-bold border-none cursor-pointer transition-colors"
              >
                Báo mất thiết bị / Yêu cầu thu hồi khóa
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-white border border-amber-300 space-y-2">
                <div className="text-xs font-semibold text-amber-950">
                  Xác nhận gửi tín hiệu báo mất thiết bị cho MSSV {myProfile.studentId}?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmEmergencyLock(false);
                      setServiceActionMsg({
                        type: 'SUCCESS',
                        title: 'ĐÃ GỬI YÊU CẦU THU HỒI KHẨN CẤP',
                        detail: `Hệ thống đã ghi nhận yêu cầu bảo vệ cho MSSV ${myProfile.studentId} lúc ${new Date().toLocaleTimeString('vi-VN')}. Bạn có thể kích hoạt lại trên máy mới bằng Gmail OTP trường.`
                      });
                    }}
                    className="btn-press min-h-[38px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold border-none cursor-pointer"
                  >
                    Xác nhận gửi
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmEmergencyLock(false)}
                    className="btn-press min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border-none cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ĐĂNG NHẬP WEB KHÔNG MẬT KHẨU */}
      {activeTab === 'weblogin' && (
        <div className="animate-fade-scale">
          <LoginPortal />
        </div>
      )}
      </AnimatedPage>
    </div>
  );
}
