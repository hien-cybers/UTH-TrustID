// src/App.jsx - UTH-TrustID Native Mobile App (Isolated Holder Node - Sinh Viên, Safe Area Tai Thỏ & Global Fault-Tolerant Spot-Check 60s)
import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { io } from 'socket.io-client';

import SplashScreen from './components/SplashScreen';
import StudentWalletPro from './pages/StudentWalletPro';
import MobileNavigation from './components/MobileNavigation';
import LiveClock from './components/LiveClock';
import StudentAuthEnrollment from './components/StudentAuthEnrollment';
import FaceIDModal from './components/FaceIDModal';
import QuickCourseCheckInModal from './components/QuickCourseCheckInModal';
import { loadStudentTheme, applyStudentTheme } from './utils/studentThemeTuner';
import {
  markCourseAttendanceVerified,
  isCourseEnrolledForQuickCheckIn,
  hasAlreadyCheckedInSession,
  getActiveStudentProfile
} from './utils/courseAutoAttendance';

const ScanPage = lazy(() => import('./pages/ScanPage'));
const ServicePortal = lazy(() => import('./pages/ServicePortal'));
const StudentThemeTuner = lazy(() => import('./components/StudentThemeTuner'));
import { useAutoLock } from './hooks/useAutoLock';
import { preWarmGPS, getSmoothedGpsPosition } from './utils/gpsDriftFilter';
import { toggleTheme as applyRootTheme } from './utils/theme';
import { clearActiveWallet } from './utils/sessionKeyVault';
import { getSocketUrl, smartFetch, retargetSocket } from './utils/backendUrl';
import { getItem } from './utils/db';
import { getOrCreateDeviceId, signWithDecryptedKey } from './utils/identityManager';
import { signAuthChallenge } from './services/did';
import { triggerScanSuccessFeedback, triggerSessionTerminatedFeedback } from './utils/hapticAudioFeedback';
import './styles/appPro.css';

import { ShieldCheck, Lock, Fingerprint, CheckCircle2, Minimize2, ExternalLink, Palette, BellRing } from 'lucide-react';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [studentTheme, setStudentTheme] = useState(() => loadStudentTheme());
  const [showThemeTuner, setShowThemeTuner] = useState(false);
  // Thông báo điểm danh nhanh 1 chạm khi cùng môn mở buổi mới (không cần quét lại QR)
  const [quickCheckInOpen, setQuickCheckInOpen] = useState(false);
  const [quickCheckInMinimized, setQuickCheckInMinimized] = useState(false);
  const [showQuickCheckInFaceId, setShowQuickCheckInFaceId] = useState(false);
  const [quickCheckInLoading, setQuickCheckInLoading] = useState(false);
  const [quickCheckInError, setQuickCheckInError] = useState('');
  const [quickCheckInPin, setQuickCheckInPin] = useState('');
  const quickCheckInPromptedRef = useRef(new Set());
  // Tự động kích hoạt màn hình khóa nếu rời app quá 30 giây (Zero-Trust Session)
  const { isLocked, unlock, lockNow } = useAutoLock(30000);
  // Trạng thái xác thực phiên 2 giai đoạn (Stage 1: Gmail OTP Claim -> Stage 2: Daily FaceID/PIN)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [forceEnrollStage1, setForceEnrollStage1] = useState(false);

  useEffect(() => {
    applyRootTheme();
    applyStudentTheme(loadStudentTheme());
    // Preload các tab phụ lúc rảnh rỗi (Idle Time) để chuyển tab mượt 0ms
    const preloadTimer = setTimeout(() => {
      import('./pages/ScanPage').catch(() => {});
      import('./pages/ServicePortal').catch(() => {});
    }, 900);
    return () => clearTimeout(preloadTimer);
  }, []);

  useEffect(() => {
    const handleOpenEnroll = () => {
      setForceEnrollStage1(true);
      setIsAuthenticated(false);
    };
    window.addEventListener('uth-open-enrollment', handleOpenEnroll);
    return () => window.removeEventListener('uth-open-enrollment', handleOpenEnroll);
  }, []);

  // Trạng thái Lớp Học Phần & Buổi Điểm Danh đang mở từ Web Portal Giảng viên (Mặc định isOpen: false khi chưa tạo lớp)
  const [activeCourseSession, setActiveCourseSession] = useState({
    isOpen: false,
    sessionId: '',
    classId: '',
    courseCode: '',
    courseName: '',
    room: '',
    sessionNumber: 1,
    radius: 35,
    networkMode: 'CELLULAR_ANY',
    nonce: ''
  });

  // Danh mục Lớp học phần phân cấp 1 - N (1 Lớp học -> Nhiều Buổi học con) đồng bộ từ Backend
  const [coursesCatalog, setCoursesCatalog] = useState([]);

  // Pre-warm GPS chạy nền ngay khi App mount để lấy sẵn toạ độ trong sessionStorage + RAM (< 5ms khi quét QR)
  useEffect(() => {
    try {
      preWarmGPS();
    } catch {}
  }, []);

  // =========================================================================
  // GLOBAL FAULT-TOLERANT SPOT-CHECK STATE (KHÔNG BAO GIỜ MẤT KHI ĐỔI TAB / TẢI LẠI)
  // =========================================================================
  const [spotCheckState, setSpotCheckState] = useState(() => {
    try {
      const saved = sessionStorage.getItem('uth_spot_check_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.isActive && parsed?.deadline && Date.now() < parsed.deadline) {
          return {
            ...parsed,
            countdown: Math.max(1, Math.ceil((parsed.deadline - Date.now()) / 1000))
          };
        }
      }
    } catch {}
    return {
      isActive: false,
      isModalOpen: false,
      countdown: 0,
      deadline: 0,
      sessionId: 'SES_A2301',
      challenge: ''
    };
  });
  const [showGlobalSpotFaceId, setShowGlobalSpotFaceId] = useState(false);
  const [spotVerifiedNotice, setSpotVerifiedNotice] = useState('');
  const globalSocketRef = useRef(null);
  const [studentIdentity, setStudentIdentity] = useState(() => getActiveStudentProfile());
  const studentIdentityRef = useRef(getActiveStudentProfile());
  const completedSpotChallengesRef = useRef(new Set());
  const activeSpotChallengeRef = useRef('');

  // Nạp thông tin sinh viên từ localStorage & IndexedDB để đối soát allowedStudents
  useEffect(() => {
    const savedProf = getActiveStudentProfile();
    if (savedProf?.studentId) {
      studentIdentityRef.current = {
        studentId: savedProf.studentId,
        fullName: savedProf.fullName || 'Nguyễn Đức Hiển'
      };
    }
    getItem('uth_student_vc')
      .then((vc) => {
        if (vc?.studentId) {
          const nextId = {
            studentId: vc.studentId,
            fullName: vc.fullName || savedProf.fullName || 'Nguyễn Đức Hiển'
          };
          studentIdentityRef.current = nextId;
          setStudentIdentity(nextId);
        }
      })
      .catch(() => {});
  }, []);

  // Lưu trạng thái Spot-check vào sessionStorage mỗi khi thay đổi để chịu lỗi Reload
  useEffect(() => {
    try {
      if (spotCheckState.isActive && spotCheckState.deadline > Date.now()) {
        sessionStorage.setItem('uth_spot_check_state', JSON.stringify(spotCheckState));
      } else {
        sessionStorage.removeItem('uth_spot_check_state');
      }
    } catch {}
  }, [spotCheckState]);

  // Bộ đếm ngược 60s chạy ngầm toàn cục dựa trên mốc thời gian thực (deadline)
  useEffect(() => {
    if (!spotCheckState.isActive || !spotCheckState.deadline) return;
    const timer = setInterval(() => {
      const remaining = Math.ceil((spotCheckState.deadline - Date.now()) / 1000);
      if (remaining <= 0) {
        sessionStorage.removeItem('uth_spot_check_state');
        setSpotCheckState({
          isActive: false,
          isModalOpen: false,
          countdown: 0,
          deadline: 0,
          sessionId: 'SES_A2301',
          challenge: ''
        });
      } else {
        setSpotCheckState((prev) => (prev.isActive ? { ...prev, countdown: remaining } : prev));
      }
    }, 500);
    return () => clearInterval(timer);
  }, [spotCheckState.isActive, spotCheckState.deadline]);

  // Lắng nghe sự kiện Spot-check toàn cục qua Socket.io & Đồng bộ liên tục từ Backend (/api/session/active)
  useEffect(() => {
    const activateSpotCheckIfEligible = (payload) => {
      if (!payload) return;
      const myMssv = studentIdentityRef.current?.studentId || '2251120000';
      const challengeId =
        payload.spotNonce || payload.challenge || ('SPOT_' + (payload.triggerTime || payload.timestamp || Date.now()));

      // Nếu sinh viên đã hoàn thành lệnh Spot-Check này rồi thì không bật lại nữa
      if (completedSpotChallengesRef.current.has(challengeId)) {
        return;
      }
      if (Array.isArray(payload.verifiedStudents) && payload.verifiedStudents.includes(myMssv)) {
        completedSpotChallengesRef.current.add(challengeId);
        return;
      }

      const allowed = payload.allowedStudents || payload.targetStudents || payload.validStudentIds;
      if (
        Array.isArray(allowed) &&
        allowed.length > 0 &&
        !allowed.includes(myMssv) &&
        !allowed.includes('2251120000')
      ) {
        return;
      }

      const durationSec = Number(payload.duration || payload.timeoutSeconds || payload.timeoutSec || 60);
      const deadline = payload.spotCheckDeadline || payload.expireAt || (Date.now() + durationSec * 1000);
      const remaining = Math.ceil((deadline - Date.now()) / 1000);
      if (remaining <= 0) return;

      // Nếu lệnh Spot-Check này đang hiển thị trên màn hình rồi thì không rung lại
      if (activeSpotChallengeRef.current === challengeId) {
        return;
      }
      activeSpotChallengeRef.current = challengeId;

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
      triggerSessionTerminatedFeedback();

      setSpotCheckState({
        isActive: true,
        isModalOpen: true,
        countdown: remaining,
        deadline,
        sessionId: payload.sessionId || 'SES_A2301',
        challenge: challengeId
      });
    };

    const syncActiveSessionFromServer = (socketInstance) => {
      smartFetch('/api/session/active')
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && d?.active && d?.session && d.session.isOpen !== false) {
            const s = d.session;
            const nextSession = {
              isOpen: s.isOpen !== false && s.status !== 'CLOSED' && s.status !== 'FINALIZED',
              sessionId: s.sessionId || 'SES_A2301',
              classId: s.classId || 'CLS_IT402_N01',
              courseCode: s.courseCode || 'IT402.N01',
              courseName: s.courseName || 'An toàn Mạng máy tính & Ứng dụng',
              room: s.room || 'A2-301',
              sessionNumber: Number(s.sessionNumber || 1),
              radius: Number(s.radius || s.maxRadius || 35),
              networkMode: s.networkMode || 'CELLULAR_ANY',
              nonce: s.nonce || 'NONCE_LIVE'
            };
            setActiveCourseSession((prev) =>
              prev.isOpen === nextSession.isOpen &&
              prev.sessionId === nextSession.sessionId &&
              prev.nonce === nextSession.nonce &&
              prev.networkMode === nextSession.networkMode &&
              prev.radius === nextSession.radius &&
              prev.courseCode === nextSession.courseCode
                ? prev
                : nextSession
            );
            const myMssv = studentIdentityRef.current?.studentId || '2251120000';
            if (socketInstance) {
              socketInstance.emit('join-session', {
                sessionId: s.sessionId,
                role: 'STUDENT',
                studentId: myMssv
              });
            }
            const myRecord = Array.isArray(s.attendees)
              ? s.attendees.find((a) => (a.studentId || a.mssv) === myMssv)
              : null;
            if (myRecord) {
              sessionStorage.setItem(
                'uth_checked_in_session',
                JSON.stringify({
                  sessionId: s.sessionId,
                  studentId: myMssv,
                  fullName: myRecord.fullName || myRecord.name || 'Nguyễn Đức Hiển',
                  timestamp: Date.now()
                })
              );
              markCourseAttendanceVerified({
                courseCode: s.courseCode || 'IT402.N01',
                classId: s.classId || '',
                courseName: s.courseName || '',
                room: s.room || 'A2-301',
                sessionId: s.sessionId
              });
            }
            // Kích hoạt ngay nếu có lệnh Tái điểm danh (Spot-Check) đang hiệu lực từ Giảng viên
            if (s.activeSpotCheck) {
              activateSpotCheckIfEligible(s.activeSpotCheck);
            }
          } else {
            setActiveCourseSession((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
          }
        })
        .catch(() => {});
    };

    let pollTimer = null;

    try {
      const socket = io(getSocketUrl(), { transports: ['websocket', 'polling'] });
      globalSocketRef.current = socket;
      retargetSocket(socket).catch(() => {});

      // Đồng bộ danh mục Lớp học phần 1 - N (1 Lớp -> N Buổi học) từ Backend
      smartFetch('/api/courses')
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && Array.isArray(d.courses)) {
            setCoursesCatalog(d.courses);
          }
        })
        .catch(() => {});

      socket.on('courses-updated', (payload) => {
        if (Array.isArray(payload?.courses)) {
          setCoursesCatalog(payload.courses);
        }
      });

      // Đồng bộ tức thì khi mở app, khi Socket tái kết nối hoặc khi sinh viên quay lại tab;
      // chỉ poll dự phòng mỗi 6s nếu Socket tạm mất kết nối (giảm re-render thừa giúp App mượt 60-120fps)
      syncActiveSessionFromServer(socket);
      socket.on('connect', () => {
        syncActiveSessionFromServer(socket);
      });
      const handleVisibilitySync = () => {
        if (document.visibilityState === 'visible') {
          syncActiveSessionFromServer(socket);
        }
      };
      document.addEventListener('visibilitychange', handleVisibilitySync);
      pollTimer = setInterval(() => {
        if (!socket.connected) {
          syncActiveSessionFromServer(null);
        }
      }, 6000);

      socket.on('session-created', (payload) => {
        if (payload?.sessionId) {
          setActiveCourseSession({
            isOpen: true,
            sessionId: payload.sessionId,
            classId: payload.classId || 'CLS_IT402_N01',
            courseCode: payload.courseCode || 'IT402.N01',
            courseName: payload.courseName || 'An toàn Mạng máy tính & Ứng dụng',
            room: payload.room || 'A2-301',
            sessionNumber: Number(payload.sessionNumber || 1),
            radius: Number(payload.maxRadius || payload.radius || 35),
            networkMode: payload.networkMode || (payload.networkPolicy === 'CAMPUS_WIFI_ONLY' ? 'CAMPUS_WIFI' : 'CELLULAR_ANY'),
            nonce: payload.nonce || 'NONCE_LIVE'
          });
          socket.emit('join-session', {
            sessionId: payload.sessionId,
            role: 'STUDENT',
            studentId: studentIdentityRef.current?.studentId || '2251120000'
          });
        }
      });

      socket.on('network-mode-updated', (payload) => {
        if (payload?.networkMode) {
          setActiveCourseSession((prev) => ({ ...prev, networkMode: payload.networkMode }));
        }
      });

      socket.on('radius-updated', (payload) => {
        if (payload?.maxRadiusMeters || payload?.radius) {
          setActiveCourseSession((prev) => ({
            ...prev,
            radius: Number(payload.maxRadiusMeters || payload.radius)
          }));
        }
      });

      socket.on('nonce-updated', (payload) => {
        if (payload?.nonce) {
          setActiveCourseSession((prev) => ({
            ...prev,
            sessionId: payload.sessionId || prev.sessionId,
            nonce: payload.nonce
          }));
        }
      });

      const handleRemoteSessionClosed = () => {
        setActiveCourseSession((prev) => ({ ...prev, isOpen: false }));
      };
      socket.on('session-closed', handleRemoteSessionClosed);
      socket.on('session-terminated', handleRemoteSessionClosed);
      socket.on('session-finalized', handleRemoteSessionClosed);

      const handleStudentCheckedIn = (e) => {
        if (e?.detail?.sessionId) {
          if (e.detail.courseCode) {
            markCourseAttendanceVerified({
              courseCode: e.detail.courseCode,
              classId: e.detail.classId,
              courseName: e.detail.courseName,
              room: e.detail.room,
              sessionId: e.detail.sessionId
            });
          }
          setQuickCheckInOpen(false);
          setQuickCheckInMinimized(false);
          socket.emit('join-session', {
            sessionId: e.detail.sessionId,
            role: 'STUDENT',
            studentId: e.detail.studentId || '2251120000'
          });
        }
      };
      window.addEventListener('uth-student-checked-in', handleStudentCheckedIn);

      socket.on('spot-check-trigger', activateSpotCheckIfEligible);
      socket.on('spot-check-start', activateSpotCheckIfEligible);
      socket.on('spot-check-requested', activateSpotCheckIfEligible);
      socket.on('auditor-override-spot-check', activateSpotCheckIfEligible);

      const handleSessionClosed = () => {
        sessionStorage.removeItem('uth_spot_check_state');
        activeSpotChallengeRef.current = '';
        setSpotCheckState((prev) => (prev.isActive ? { ...prev, isActive: false, isModalOpen: false, countdown: 0 } : prev));
        setActiveCourseSession((prev) => ({ ...prev, isOpen: false }));
      };
      socket.on('session-finalized', handleSessionClosed);
      socket.on('session-closed', handleSessionClosed);
      socket.on('session-terminated', handleSessionClosed);

      // Lắng nghe sự kiện Thu hồi khóa (revokeKey) / Khôi phục khóa (unrevokeKey) từ Quản trị viên Tối cao
      socket.on('identity-revoked', () => {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([250, 100, 250]);
        }
        triggerSessionTerminatedFeedback();
        setSpotVerifiedNotice(
          '🚫 CẢNH BÁO AN NINH: Thẻ định danh DID trên thiết bị này vừa bị Quản trị viên thu hồi khóa (revokeKey)!'
        );
      });

      socket.on('identity-unrevoked', () => {
        triggerScanSuccessFeedback();
        setSpotVerifiedNotice(
          '🔓 Thẻ định danh DID đã được Quản trị viên khôi phục trạng thái Hợp lệ (unrevokeKey)!'
        );
        setTimeout(() => setSpotVerifiedNotice(''), 6000);
      });

      socket.on('attendee-revoked', (payload) => {
        const myMssv = studentIdentityRef.current?.studentId || '2251120000';
        if (payload?.studentId === myMssv) {
          triggerSessionTerminatedFeedback();
          setSpotVerifiedNotice(
            `⚠️ Kết quả điểm danh phiên ${payload.sessionId} đã bị hủy bởi Thanh tra/Giảng viên: ${payload.reason || 'Vi phạm quy chế IDS'}`
          );
        }
      });

      return () => {
        if (pollTimer) clearInterval(pollTimer);
        document.removeEventListener('visibilitychange', handleVisibilitySync);
        window.removeEventListener('uth-student-checked-in', handleStudentCheckedIn);
        socket.disconnect();
      };
    } catch {
      return () => {
        if (pollTimer) clearInterval(pollTimer);
      };
    }
  }, []);

  const isQuickCheckInSessionValid =
    Boolean(activeCourseSession?.isOpen) &&
    Boolean(activeCourseSession?.sessionId) &&
    Boolean(activeCourseSession?.courseCode) &&
    isCourseEnrolledForQuickCheckIn(activeCourseSession.courseCode) &&
    !hasAlreadyCheckedInSession(activeCourseSession.courseCode, activeCourseSession.sessionId);

  // Tự động hiện thông báo điểm danh nhanh 1 chạm khi cùng môn (đã quét QR ít nhất 1 lần) mở buổi mới
  useEffect(() => {
    if (!isAuthenticated || isLocked || showSplash || spotCheckState.isActive) return undefined;
    if (!isQuickCheckInSessionValid) return undefined;

    const { sessionId } = activeCourseSession;
    if (quickCheckInPromptedRef.current.has(sessionId)) return undefined;

    quickCheckInPromptedRef.current.add(sessionId);
    const promptTimer = setTimeout(() => {
      setQuickCheckInError('');
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([120, 60, 120]);
      }
      setQuickCheckInOpen(true);
      setQuickCheckInMinimized(false);
    }, 80);

    return () => clearTimeout(promptTimer);
  }, [
    isAuthenticated,
    isLocked,
    showSplash,
    spotCheckState.isActive,
    isQuickCheckInSessionValid,
    activeCourseSession
  ]);

  // Thực hiện ký số EIP-191 & gửi điểm danh 1 chạm (không cần mở camera quét QR)
  const executeQuickCourseCheckIn = async () => {
    setShowQuickCheckInFaceId(false);
    if (!activeCourseSession?.isOpen || !activeCourseSession?.sessionId) return;

    setQuickCheckInLoading(true);
    setQuickCheckInError('');

    try {
      const vc = (await getItem('uth_student_vc')) || {};
      const studentId = vc.studentId || studentIdentityRef.current.studentId || '2251120000';
      const fullName = vc.fullName || studentIdentityRef.current.fullName || 'Nguyễn Đức Hiển';
      const major = vc.major || 'An toàn Thông tin';
      const privateKey =
        vc.privateKey || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
      const address = vc.address || '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

      const deviceId = getOrCreateDeviceId();
      const timestamp = Date.now();
      const smoothedPos = getSmoothedGpsPosition() || {
        lat: 10.79921,
        lon: 106.70561,
        accuracy: 8,
        isMock: false
      };

      const sid = activeCourseSession.sessionId;
      const cleanPin = String(quickCheckInPin || '').replace(/\D/g, '').trim();
      if (cleanPin.length !== 6) {
        setQuickCheckInError('Vui lòng nhập đủ 6 chữ số Mã PIN trên màn chiếu phòng học!');
        setQuickCheckInLoading(false);
        return;
      }
      const rawChallenge = `${sid}:PIN_${cleanPin}:${Number(smoothedPos.lat).toFixed(6)}:${Number(smoothedPos.lon).toFixed(6)}:${deviceId}:${timestamp}`;

      let signature = '';
      let signingAddress = address;
      try {
        const signVault = await signWithDecryptedKey('123456', rawChallenge);
        signature = signVault.signature;
        signingAddress = signVault.address || address;
      } catch {
        const sigRes = await signAuthChallenge({ privateKey, address }, rawChallenge);
        signature = sigRes.signature || '';
        if (sigRes.signerAddress) signingAddress = sigRes.signerAddress;
      }

      const submitRes = await smartFetch('/api/attendance/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sid,
          manualPin: cleanPin,
          isQuickCheckIn: true,
          timestamp,
          deviceId,
          gpsTelemetry: {
            accuracy: smoothedPos.accuracy || 8,
            isMock: Boolean(smoothedPos.isMock)
          },
          studentCoords: {
            lat: smoothedPos.lat,
            lon: smoothedPos.lon,
            accuracy: smoothedPos.accuracy || 8,
            isMock: Boolean(smoothedPos.isMock)
          },
          studentData: {
            studentId,
            fullName,
            name: fullName,
            major,
            avatar: vc.avatar,
            address: signingAddress,
            merkleRoot: vc.merkleRoot
          },
          signature,
          merkleProof:
            vc.merkleProof || ['0xc20012ebb83fb968595ea40941c9a7393e8f36616ddc90df8db9cf50bb0baf85']
        })
      });

      const submitData = await submitRes.json().catch(() => ({}));
      if (!submitRes.ok || !submitData?.success) {
        setQuickCheckInError(submitData?.error || 'Không thể điểm danh nhanh. Vui lòng kiểm tra lại Mã PIN hoặc quét QR.');
        setQuickCheckInOpen(true);
        return;
      }
      setQuickCheckInPin('');

      const checkedInMeta = {
        sessionId: submitData.record?.sessionId || sid,
        classId: activeCourseSession.classId,
        courseCode: activeCourseSession.courseCode,
        courseName: activeCourseSession.courseName,
        room: activeCourseSession.room,
        sessionNumber: activeCourseSession.sessionNumber,
        studentId,
        fullName,
        timestamp
      };
      sessionStorage.setItem('uth_checked_in_session', JSON.stringify(checkedInMeta));
      markCourseAttendanceVerified(checkedInMeta);
      window.dispatchEvent(new CustomEvent('uth-student-checked-in', { detail: checkedInMeta }));

      triggerScanSuccessFeedback();
      setQuickCheckInOpen(false);
      setQuickCheckInMinimized(false);
      setSpotVerifiedNotice(
        `✓ Đã điểm danh nhanh thành công ${activeCourseSession.courseCode} (Buổi ${activeCourseSession.sessionNumber || 1}) — không cần quét lại QR!`
      );
      setTimeout(() => setSpotVerifiedNotice(''), 6000);
    } catch {
      setQuickCheckInError('Lỗi kết nối máy chủ. Bạn có thể bấm Quét bằng Camera để điểm danh.');
      setQuickCheckInOpen(true);
    } finally {
      setQuickCheckInLoading(false);
    }
  };

  // Kích hoạt quét Face ID cho Spot-Check từ bất kỳ màn hình nào (Banner, Modal hoặc Thẻ Sinh Viên)
  const handleTriggerSpotCheckFaceID = useCallback(() => {
    setSpotCheckState((prev) => ({ ...prev, isModalOpen: false }));
    setShowGlobalSpotFaceId(true);
  }, []);

  // Sau khi quét Face ID thành công -> Ký số EIP-191 và gửi lên Backend Grace Spot-Check
  const handleCompleteGlobalSpotCheck = async () => {
    setShowGlobalSpotFaceId(false);
    try {
      const targetSpotNonce = spotCheckState.challenge || 'SPOT_CHECK';
      const targetSid = spotCheckState.sessionId || 'SES_A2301';
      completedSpotChallengesRef.current.add(targetSpotNonce);
      activeSpotChallengeRef.current = '';

      let studentId = studentIdentityRef.current.studentId || '2251120000';
      let fullName = studentIdentityRef.current.fullName || 'Nguyễn Đức Hiển';
      let privateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

      try {
        const vc = (await getItem('uth_student_vc')) || {};
        if (vc.studentId) studentId = vc.studentId;
        if (vc.fullName) fullName = vc.fullName;
        if (vc.privateKey) privateKey = vc.privateKey;
      } catch {}

      let sig = '';
      try {
        const signVault = await signWithDecryptedKey('123456', targetSpotNonce);
        sig = signVault.signature;
      } catch {
        const sigRes = await signAuthChallenge({ privateKey }, targetSpotNonce);
        sig = sigRes.signature;
      }

      globalSocketRef.current?.emit('submit-spot-check', {
        sessionId: targetSid,
        studentId,
        signature: sig
      });

      const verifyRes = await smartFetch('/api/attendance/spot-check-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: targetSid,
          studentId,
          fullName,
          faceIdVerified: true
        })
      }).catch(() => null);

      if (verifyRes && !verifyRes.ok) {
        const errData = await verifyRes.json().catch(() => ({}));
        setSpotVerifiedNotice(errData.error || 'Tái điểm danh bị từ chối!');
        setTimeout(() => setSpotVerifiedNotice(''), 5000);
        return;
      }

      triggerScanSuccessFeedback();
      sessionStorage.removeItem('uth_spot_check_state');
      setSpotCheckState({
        isActive: false,
        isModalOpen: false,
        countdown: 0,
        deadline: 0,
        sessionId: targetSid,
        challenge: ''
      });
      setSpotVerifiedNotice(
        `Đã xác nhận lại có mặt thành công lúc ${new Date().toLocaleTimeString('vi-VN')}!`
      );
      setTimeout(() => setSpotVerifiedNotice(''), 6000);
    } catch (err) {
      console.error('Global Spot-Check error:', err);
    }
  };

  const handleLockSession = () => {
    clearActiveWallet();
    lockNow();
  };

  const portalHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const facultyPortalUrl = `https://${portalHost}:5174`;

  // Màn hình cô lập miền đặc quyền (Privilege Domain Separation) nếu ai đó truy cập đường dẫn Cán bộ từ Mobile App
  const renderPrivilegeSeparationGuard = () => (
    <div className="glass-card animate-fade-scale" style={{ borderRadius: '18px', padding: '24px 18px', textAlign: 'center', marginTop: '12px' }}>
      <div style={{
        width: '48px',
        height: '48px',
        borderRadius: '14px',
        background: 'rgba(6, 182, 212, 0.14)',
        border: '1px solid rgba(6, 182, 212, 0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 12px',
        color: '#06B6D4'
      }}>
        <ShieldCheck size={24} />
      </div>
      <div style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: '999px',
        background: 'rgba(16, 185, 129, 0.12)',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        color: '#10B981',
        fontSize: '10px',
        fontWeight: 800,
        letterSpacing: '0.5px',
        marginBottom: '8px'
      }}>
        ZERO-TRUST • PRIVILEGE DOMAIN SEPARATION
      </div>
      <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 8px' }}>
        Cổng Giảng Viên & Admin Đã Tách Sang Web Portal Độc Lập
      </h3>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.55, margin: '0 0 14px' }}>
        Để ngăn chặn dịch ngược mã nguồn (Reverse Engineering) trên gói APK/IPA Sinh viên, toàn bộ <b>Faculty & Admin Command Center</b> đã được cô lập sang miền độc lập trên Laptop/PC (<b>Port 5174</b>).
      </p>
      <a
        href={facultyPortalUrl}
        target="_blank"
        rel="noreferrer"
        className="btn-press"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
          width: '100%',
          padding: '12px 16px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #0284C7, #06B6D4)',
          color: '#FFFFFF',
          fontSize: '12.5px',
          fontWeight: 800,
          textDecoration: 'none',
          boxShadow: '0 6px 20px rgba(6, 182, 212, 0.3)'
        }}
      >
        <ExternalLink size={15} />
        <span>Mở Web Portal Giảng Viên ({facultyPortalUrl})</span>
      </a>
    </div>
  );

  return (
    <div className="w-full min-h-screen bg-slate-100 dark:bg-white text-slate-900 dark:text-slate-700 transition-colors duration-200 flex flex-col items-center justify-center">
      {/* Màn hình khởi động động (Animated Splash Screen) hiển thị khi vừa mở ứng dụng */}
      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      )}

      {/* CỔNG XÁC THỰC 2 GIAI ĐOẠN (Hiển thị ngay sau khi Splash Screen hoàn tất) */}
      {!showSplash && (!isAuthenticated || isLocked || forceEnrollStage1) && (
        <StudentAuthEnrollment
          forceEnroll={forceEnrollStage1}
          onAuthSuccess={(profile) => {
            if (profile?.studentId) {
              const nextId = {
                studentId: profile.studentId,
                fullName: profile.fullName || profile.name || 'Nguyễn Đức Hiển'
              };
              studentIdentityRef.current = nextId;
              setStudentIdentity(nextId);
            }
            setForceEnrollStage1(false);
            setIsAuthenticated(true);
            unlock();
            window.dispatchEvent(new CustomEvent('uth-vc-updated', { detail: profile }));
          }}
        />
      )}

      {/* Giao diện chính của ứng dụng Sinh viên (Holder Node) */}
      <BrowserRouter>
      {/* Khung Smartphone 430px Cố Định Chính Giữa + Tự Động Tụt Dưới Tai Thỏ / Dynamic Island (--sat) */}
      <div className="mobile-viewport mobile-app-root bg-[#F7F9FC] text-[#0F172A]">
        
        {/* Top Header Tối Giản Phong Cách iOS Hiện Đại (Không đường viền nặng) */}
        <header
          className="transition-colors duration-200"
          style={{
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            zIndex: 50,
            padding: '12px 16px 8px',
            width: '100%',
            backgroundColor: 'var(--student-surface, #F7F9FC)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            
            {/* Avatar / Logo UTH + Lời chào gọn gàng */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-xs shadow-sm"
                style={{
                  background:
                    'linear-gradient(135deg, var(--student-primary-light, #3B82F6) 0%, var(--student-primary, #2563EB) 100%)'
                }}
              >
                {(() => {
                  const prof = getActiveStudentProfile();
                  const parts = String(prof.fullName || 'SV').trim().split(/\s+/);
                  return parts.length >= 2
                    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
                    : String(prof.fullName || 'SV').slice(0, 2).toUpperCase();
                })()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="text-slate-500 text-[11px] font-medium truncate leading-tight">
                  Xin chào, {getActiveStudentProfile().fullName}
                </div>
                <div className="font-bold text-[15.5px] tracking-tight text-[#0F172A] truncate leading-snug">
                  Ví Sinh Viên UTH
                </div>
              </div>
            </div>

            {/* Cụm nút tròn trắng mềm (Tinh chỉnh màu + Khóa phiên) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexShrink: 0 }}>
              <LiveClock />

              <button
                type="button"
                onClick={() => setShowThemeTuner(true)}
                title="Đổi màu giao diện"
                aria-label="Đổi màu giao diện"
                className="btn-press w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-slate-100 shadow-[0_4px_12px_rgba(15,23,42,0.06)] flex items-center justify-center cursor-pointer transition-colors"
                style={{ color: 'var(--student-primary, #2563EB)' }}
              >
                <Palette size={15} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleLockSession}
                title="Khóa ứng dụng"
                aria-label="Khóa ứng dụng"
                className="btn-press w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-slate-100 shadow-[0_4px_12px_rgba(15,23,42,0.06)] text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
              >
                <Lock size={14} aria-hidden="true" />
              </button>
            </div>

          </div>
        </header>

        {/* 2. BANNER CẢNH BÁO KHẨN CẤP GHIM TRÊN MỌI MÀN HÌNH NẾU ĐANG TRONG 60S SPOT-CHECK */}
        {spotCheckState.isActive && !spotCheckState.isModalOpen && (
          <div
            onClick={() => setSpotCheckState((prev) => ({ ...prev, isModalOpen: true }))}
            className="sticky top-[53px] z-40 mx-3 mt-2 p-3 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-2 cursor-pointer shadow-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="relative flex h-3 w-3 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F59E0B] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#F59E0B]" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-900 m-0 truncate">
                  Giảng viên kiểm tra có mặt ({spotCheckState.countdown}s)
                </p>
                <p className="text-[11px] text-amber-800 m-0 truncate">
                  Chạm để xác nhận Face ID ngay
                </p>
              </div>
            </div>
            <span className="relative inline-flex items-center flex-shrink-0">
              <span className="relative px-3 py-1.5 rounded-xl bg-[#F59E0B] text-white font-mono font-bold text-xs tabular-nums">
                {spotCheckState.countdown}s
              </span>
            </span>
          </div>
        )}

        {/* 2.5 BANNER ĐIỂM DANH NHANH 1 CHẠM KHI THU GỌN THÔNG BÁO MÔN ĐÃ LƯU */}
        {!spotCheckState.isActive &&
          quickCheckInMinimized &&
          activeCourseSession?.isOpen &&
          !hasAlreadyCheckedInSession(activeCourseSession.courseCode, activeCourseSession.sessionId) && (
            <div
              onClick={() => {
                setQuickCheckInMinimized(false);
                setQuickCheckInOpen(true);
              }}
              className="sticky top-[53px] z-40 mx-3 mt-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-2 cursor-pointer shadow-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BellRing size={16} className="text-emerald-600 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900 m-0 truncate">
                    {activeCourseSession.courseCode} (Buổi {activeCourseSession.sessionNumber || 1}) đang mở điểm danh
                  </p>
                  <p className="text-[11px] text-emerald-800 m-0 truncate">
                    Chạm để điểm danh nhanh 1 chạm (không cần mở camera)
                  </p>
                </div>
              </div>
              <span
                className="px-3 py-1.5 rounded-xl text-white font-bold text-xs flex-shrink-0"
                style={{ backgroundColor: 'var(--student-primary, #1E3A5F)' }}
              >
                Điểm danh
              </span>
            </div>
          )}

        {/* Thông báo hoàn tất Spot-check toàn cục */}
        {spotVerifiedNotice && (
          <div role="status" aria-live="polite" className="mx-3 mt-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0" aria-hidden="true" />
            <span>{spotVerifiedNotice}</span>
          </div>
        )}

        {/* Vùng Nội Dung Cuộn Bên Trong Khung Điện Thoại */}
        <main
          className="mobile-scroll-body text-[#0F172A] transition-colors duration-200"
          style={{ backgroundColor: 'var(--student-surface, #F4F7FA)' }}
        >
          <Suspense fallback={<div className="p-6 text-center text-xs text-slate-500">Đang tải...</div>}>
          <Routes>
            {/* 1. VAI TRÒ HOLDER - SINH VIÊN (/student & /wallet) */}
            <Route path="/" element={<Navigate to="/student" replace />} />
            <Route
              path="/student"
              element={
                <StudentWalletPro
                  initialTab="CARD"
                  activeCourseSession={activeCourseSession}
                  coursesCatalog={coursesCatalog}
                  spotCheckState={spotCheckState}
                  onTriggerSpotCheckFaceID={handleTriggerSpotCheckFaceID}
                  onTriggerQuickCourseCheckIn={() => {
                    setQuickCheckInError('');
                    setShowQuickCheckInFaceId(true);
                  }}
                />
              }
            />
            <Route
              path="/wallet"
              element={
                <StudentWalletPro
                  initialTab="CARD"
                  activeCourseSession={activeCourseSession}
                  coursesCatalog={coursesCatalog}
                  spotCheckState={spotCheckState}
                  onTriggerSpotCheckFaceID={handleTriggerSpotCheckFaceID}
                  onTriggerQuickCourseCheckIn={() => {
                    setQuickCheckInError('');
                    setShowQuickCheckInFaceId(true);
                  }}
                />
              }
            />
            <Route
              path="/history"
              element={
                <StudentWalletPro
                  initialTab="HISTORY"
                  activeCourseSession={activeCourseSession}
                  coursesCatalog={coursesCatalog}
                  spotCheckState={spotCheckState}
                  onTriggerSpotCheckFaceID={handleTriggerSpotCheckFaceID}
                  onTriggerQuickCourseCheckIn={() => {
                    setQuickCheckInError('');
                    setShowQuickCheckInFaceId(true);
                  }}
                />
              }
            />
            <Route
              path="/scan"
              element={
                <ScanPage
                  activeCourseSession={activeCourseSession}
                  coursesCatalog={coursesCatalog}
                  spotCheckState={spotCheckState}
                  onTriggerSpotCheckFaceID={handleTriggerSpotCheckFaceID}
                />
              }
            />

            {/* 2. CỔNG DỊCH VỤ SỐ SINH VIÊN */}
            <Route path="/services" element={<ServicePortal />} />
            <Route path="/portal" element={<Navigate to="/services" replace />} />

            {/* 3. MIỀN ĐẶC QUYỀN GIẢNG VIÊN / ADMIN ĐÃ ĐƯỢC TÁCH SANG PORT 5174 */}
            <Route path="/login" element={renderPrivilegeSeparationGuard()} />
            <Route path="/faculty" element={renderPrivilegeSeparationGuard()} />
            <Route path="/command-center" element={renderPrivilegeSeparationGuard()} />
            <Route path="/admin" element={renderPrivilegeSeparationGuard()} />

            <Route path="*" element={<Navigate to="/wallet" replace />} />
          </Routes>
          </Suspense>
        </main>

        {/* Thanh Điều Hướng Dưới Cùng Dành Riêng Cho Sinh Viên (Holder Node) */}
        <MobileNavigation
          activeCourseSession={activeCourseSession}
          spotCheckState={spotCheckState}
        />

      </div>

      {/* MODAL SPOT-CHECK KHẨN CẤP TOÀN CỤC (CHỐNG CLICK-OUTSIDE MẤT LƯỢT) */}
      {spotCheckState.isActive && spotCheckState.isModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100dvh',
            background: 'rgba(15, 23, 42, 0.35)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99998,
            padding: '20px',
            boxSizing: 'border-box'
          }}
          // Vô hiệu hóa click-outside để sinh viên không bao giờ lỡ tay bấm ra ngoài làm mất lượt điểm danh
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="glass-card animate-fade-scale"
            style={{
              width: '100%',
              maxWidth: '360px',
              background: '#FFFFFF',
              border: '2px solid #F59E0B',
              borderRadius: '24px',
              padding: '22px 18px 18px',
              textAlign: 'center',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.16)'
            }}
          >
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: '#FFFBEB',
              border: '1px solid #FCD34D',
              color: '#B45309',
              fontSize: '11px',
              fontWeight: 700,
              marginBottom: '12px'
            }}>
              <span>KIỂM TRA CÓ MẶT</span>
              <span style={{
                background: '#F59E0B',
                color: '#FFFFFF',
                padding: '1px 7px',
                borderRadius: '999px',
                fontFamily: 'JetBrains Mono',
                fontWeight: 700
              }}>
                {spotCheckState.countdown}s
              </span>
            </div>

            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '999px',
                border: '4px solid #F59E0B',
                background: '#FFFBEB',
                color: '#B45309',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
                fontFamily: 'JetBrains Mono',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              <span style={{ fontSize: '20px', fontWeight: 700, lineHeight: 1 }}>{spotCheckState.countdown}s</span>
              <span style={{ fontSize: '9px', fontWeight: 600 }}>Còn lại</span>
            </div>

            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
              Yêu Cầu Xác Thực Lại Face ID
            </h3>
            <p style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5, margin: '0 0 16px' }}>
              Giảng viên yêu cầu xác thực lại tại lớp <b style={{ color: '#0F172A' }}>{activeCourseSession.courseCode} ({activeCourseSession.room})</b>. Vui lòng hoàn tất trước khi hết giờ để giữ trạng thái <b style={{ color: '#10B981' }}>Có Mặt</b>.
            </p>

            <button
              type="button"
              onClick={handleTriggerSpotCheckFaceID}
              className="btn-press"
              style={{
                width: '100%',
                minHeight: '44px',
                padding: '12px 16px',
                borderRadius: '14px',
                border: 'none',
                background: '#2563EB',
                color: '#FFFFFF',
                fontSize: '13.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
                boxShadow: '0 6px 18px rgba(37, 99, 235, 0.25)',
                marginBottom: '10px'
              }}
            >
              <Fingerprint size={18} />
              <span>Xác Thực Face ID Ngay</span>
            </button>

            <button
              type="button"
              onClick={() => setSpotCheckState((prev) => ({ ...prev, isModalOpen: false }))}
              className="btn-press"
              style={{
                width: '100%',
                minHeight: '40px',
                padding: '9px 12px',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                background: '#F4F7FA',
                color: '#475569',
                fontSize: '11.5px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                cursor: 'pointer'
              }}
            >
              <Minimize2 size={13} />
              <span>Thu gọn lên thanh cảnh báo</span>
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL FACE ID TOÀN CỤC CHO SPOT-CHECK (KHI TẮT VẪN GIỮ NGUYÊN PHIÊN 60S) */}
      <FaceIDModal
        isOpen={showGlobalSpotFaceId}
        onSuccess={handleCompleteGlobalSpotCheck}
        onCancel={() => {
          // Không hủy phiên Spot-check nếu sinh viên lỡ tay đóng FaceIDModal, chỉ thu về Banner/Modal
          setShowGlobalSpotFaceId(false);
        }}
        onFallbackPin={handleCompleteGlobalSpotCheck}
        studentName={studentIdentity.fullName}
        studentId={studentIdentity.studentId}
        reason={`Xác nhận có mặt trên lớp (Còn ${spotCheckState.countdown}s)`}
      />
      {/* Thông báo điểm danh nhanh cho môn đã quét QR trước đó (yêu cầu Mã PIN 6 số trên màn chiếu) */}
      <QuickCourseCheckInModal
        isOpen={quickCheckInOpen && isQuickCheckInSessionValid}
        session={activeCourseSession}
        classroomPin={quickCheckInPin}
        onClassroomPinChange={(val) => {
          setQuickCheckInPin(val);
          setQuickCheckInError('');
        }}
        loading={quickCheckInLoading}
        errorMsg={quickCheckInError}
        onConfirmQuickCheckIn={() => {
          setQuickCheckInOpen(false);
          setShowQuickCheckInFaceId(true);
        }}
        onMinimize={() => {
          setQuickCheckInOpen(false);
          setQuickCheckInMinimized(true);
        }}
      />

      {/* Modal Face ID cho Điểm danh nhanh 1 chạm (không cần quét lại QR) */}
      <FaceIDModal
        isOpen={showQuickCheckInFaceId}
        onSuccess={executeQuickCourseCheckIn}
        onCancel={() => {
          setShowQuickCheckInFaceId(false);
          setQuickCheckInMinimized(true);
        }}
        onFallbackPin={executeQuickCourseCheckIn}
        studentName={studentIdentity.fullName}
        studentId={studentIdentity.studentId}
        reason={`Điểm danh nhanh ${activeCourseSession.courseCode || ''} (Buổi ${activeCourseSession.sessionNumber || 1})`}
      />

      {/* Bộ tinh chỉnh màu giao diện trực tiếp */}
      {showThemeTuner && (
        <Suspense fallback={null}>
          <StudentThemeTuner
            isOpen={showThemeTuner}
            onClose={() => setShowThemeTuner(false)}
            theme={studentTheme}
            onThemeChange={setStudentTheme}
          />
        </Suspense>
      )}
      </BrowserRouter>
    </div>
  );
}
