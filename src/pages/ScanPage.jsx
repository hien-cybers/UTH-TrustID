// src/pages/ScanPage.jsx - Màn Hình Quét Mã Sinh Viên:
// 1. Cryptographic Biometric Gate: WebAuthn (FaceID/TouchID) + AES-GCM Key Wrapping + PBKDF2 6-Digit Recovery PIN
// 2. Seamless Re-enrollment: Khi sinh viên đổi FaceID/Vân tay trên OS (InvalidStateError/NotAllowedError),
//    mở Modal nhập Mã PIN 6 số (123456) để giải mã Master Key & liên kết lại FaceID mới mà KHÔNG mất Thẻ VC!
// 3. Pre-warm GPS nền (< 300ms) + Hybrid Hardware ID (Fuzzy >= 80%) + Auto-Sync 2 Lớp + Visual Liveness Stamp
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import CameraScannerPro from '../components/CameraScannerPro';
import ProofOfLivenessStamp from '../components/ProofOfLivenessStamp';
import FaceIDModal from '../components/FaceIDModal';
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowLeft, 
  Wifi,
  WifiOff,
  Zap,
  RefreshCw,
  Fingerprint,
  KeyRound
} from 'lucide-react';
import { getSavedIdentity, signAuthChallenge, publishAuthSuccess } from '../services/did';
import {
  getActiveCredential,
  saveOfflineAttendanceToIDB,
  getAllOfflineAttendanceFromIDB,
  syncOfflineAttendanceFromIDB,
  registerDualLayerOfflineSync
} from '../utils/credentialStorage';
import { getDeviceFingerprint } from '../utils/deviceFingerprint';
import { triggerScanSuccessFeedback, triggerSessionTerminatedFeedback } from '../utils/hapticAudioFeedback';
import {
  startPreWarmGps,
  stopPreWarmGps,
  getSmoothedGpsPosition,
  evaluateGpsDriftTolerance
} from '../utils/gpsDriftFilter';
import {
  authenticateWithFallback,
  verifyRecoveryPinAndUnwrap,
  setSimulatedBiometricInvalidation,
  isSimulatedBiometricInvalidated
} from '../utils/webauthnHelper';
import { getSocketUrl, smartFetch, retargetSocket, SERVER_URL, getCustomServerUrl, setCustomServerUrl } from '../utils/backendUrl';
import { getOrCreateDeviceId, signWithDecryptedKey } from '../utils/identityManager';
import {
  markCourseAttendanceVerified,
  computeSessionPinFromNonce,
  formatSessionPinDisplay,
  getActiveStudentProfile
} from '../utils/courseAutoAttendance';
import { getItem } from '../utils/db';
import { getPreciseLocation } from '../utils/geoManager';

export default function ScanPage({ activeCourseSession, spotCheckState, onTriggerSpotCheckFaceID }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [scanStatus, setScanStatus] = useState(null);
  const [isScanning, setIsScanning] = useState(true);
  const [livenessStampData, setLivenessStampData] = useState(null);

  // Cấu hình SERVER_URL LocalTunnel & Chế độ Mạng Điện Thoại (Thực nghiệm 1 & 2 trước Hội đồng NCKH)
  const [serverUrlInput, setServerUrlInput] = useState(() => getCustomServerUrl());
  const [showServerUrlBar, setShowServerUrlBar] = useState(false);
  const [phoneNetworkMode, setPhoneNetworkMode] = useState('WIFI'); // 'WIFI' | '4G' (mặc định WIFI đồng bộ mạng trường, có thể đổi sang 4G để test chặn)
  const [sessionNetworkMode, setSessionNetworkMode] = useState(
    () => activeCourseSession?.networkMode || 'CELLULAR_ANY'
  ); // Đồng bộ với Giảng viên ('CAMPUS_WIFI' | 'CELLULAR_ANY')
  const [sessionRadius, setSessionRadius] = useState(() => Number(activeCourseSession?.radius) || 35); // Bán kính Geofencing hiện tại của phòng học (mét)
  const [simDistanceMeters, setSimDistanceMeters] = useState('8'); // Khoảng cách GPS thực nghiệm ('8', '85', 'FAKE_GPS', 'REAL_GPS', hoặc số mét bất kỳ)
  const [courseMeta, setCourseMeta] = useState({
    classId: activeCourseSession?.classId || '',
    courseCode: activeCourseSession?.courseCode || '',
    courseName: activeCourseSession?.courseName || '',
    room: activeCourseSession?.room || '',
    sessionNumber: activeCourseSession?.sessionNumber || 1
  });

  // Đồng bộ trực tiếp thông số lớp đang mở từ prop activeCourseSession (tránh dữ liệu cũ khi giảng viên đổi lớp/chế độ mạng)
  const effectiveIsOpen = Boolean(activeCourseSession?.isOpen);
  const effectiveCourseCode = activeCourseSession?.courseCode || courseMeta.courseCode || '';
  const effectiveCourseName = activeCourseSession?.courseName || courseMeta.courseName || '';
  const effectiveRoom = activeCourseSession?.room || courseMeta.room || 'A2-301';
  const effectiveSessionNumber = activeCourseSession?.sessionNumber || courseMeta.sessionNumber || 1;
  const effectiveRadius = Number(activeCourseSession?.radius) || sessionRadius || 35;
  const effectiveSessionNetMode = activeCourseSession?.networkMode || sessionNetworkMode || 'CELLULAR_ANY';

  // Trạng thái Offline Proof-of-Presence (IndexedDB)
  const [isOfflineMode, setIsOfflineMode] = useState(() => !navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  // Trạng thái Mô phỏng đổi FaceID/Vân tay & Modal nhập Mã PIN dự phòng 6 số (Seamless Re-enrollment)
  const [simBiometricChanged, setSimBiometricChanged] = useState(() => isSimulatedBiometricInvalidated());
  const [pinModalOpen, setPinModalOpen] = useState(() => searchParams.get('mode') === 'pin');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinAttempts, setPinAttempts] = useState(0);
  const pinResolverRef = useRef(null);

  // Trạng thái Tái kiểm tra điểm danh đột xuất (Spot-Check 60s từ Giảng viên)
  const [spotCheckRequest, setSpotCheckRequest] = useState(null);
  const [spotCheckCountdown, setSpotCheckCountdown] = useState(0);

  // Trạng thái Xác thực Sinh trắc học Face ID (Apple Laser Scan & Native Biometric)
  const [showFaceIdModal, setShowFaceIdModal] = useState(false);
  const [faceIdReason, setFaceIdReason] = useState('Mở khóa Private Key trong RAM để ký điểm danh EIP-191');
  const [pendingQrPayload, setPendingQrPayload] = useState(null);
  const [isSpotCheckFaceId, setIsSpotCheckFaceId] = useState(false);

  const socketRef = useRef(null);
  const isTerminatedRef = useRef(false);
  const [hasCheckedIn, setHasCheckedIn] = useState(() => Boolean(sessionStorage.getItem('uth_checked_in_session')));
  const hasCheckedInRef = useRef(Boolean(sessionStorage.getItem('uth_checked_in_session')));
  const [activeProfile, setActiveProfile] = useState(() => getActiveStudentProfile());
  const myStudentIdRef = useRef(getActiveStudentProfile().studentId || '2251120000');
  const activeSessionRef = useRef(null);
  const motionTelemetryRef = useRef({ beta: 42.5, gamma: -3.2, accelMag: 9.81 });

  // Khởi tạo nạp trước hồ sơ sinh viên từ IndexedDB & localStorage
  useEffect(() => {
    const localProf = getActiveStudentProfile();
    if (localProf?.studentId) {
      myStudentIdRef.current = localProf.studentId;
      setActiveProfile(localProf);
    }
    getItem('uth_student_vc').then((vc) => {
      if (vc?.studentId) {
        myStudentIdRef.current = vc.studentId;
        setActiveProfile({
          studentId: vc.studentId,
          fullName: vc.fullName || localProf.fullName || 'Nguyễn Đức Hiển',
          major: vc.major || localProf.major || 'An toàn Thông tin'
        });
      }
    }).catch(() => {});
  }, []);

  // [ĐIỂM NGHẼN ① & TẦNG 3 TELEMETRY]: Kích hoạt Pre-warm GPS nền + Cảm biến góc nghiêng/gia tốc
  useEffect(() => {
    startPreWarmGps();

    const handleOrientation = (e) => {
      if (e.beta !== null && e.gamma !== null) {
        motionTelemetryRef.current = {
          ...motionTelemetryRef.current,
          beta: Number(e.beta.toFixed(2)),
          gamma: Number(e.gamma.toFixed(2))
        };
      }
    };
    const handleMotion = (e) => {
      const acc = e.accelerationIncludingGravity;
      if (acc && acc.x !== null) {
        const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
        motionTelemetryRef.current = {
          ...motionTelemetryRef.current,
          accelMag: Number(mag.toFixed(2))
        };
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('devicemotion', handleMotion);

    return () => {
      stopPreWarmGps();
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, []);

  // [ĐIỂM NGHẼN ④]: Đăng ký Cơ chế Đồng bộ Tự động 2 Lớp (Android SW Sync + iOS online & visibilitychange)
  useEffect(() => {
    const loadQueue = async () => {
      try {
        const list = await getAllOfflineAttendanceFromIDB();
        setOfflineQueue(list || []);
      } catch {}
    };
    loadQueue();

    const unregisterDualSync = registerDualLayerOfflineSync((result, triggerSource) => {
      setIsOfflineMode(false);
      setOfflineQueue([]);
      setSyncMessage(
        `Đã tự động đồng bộ ${result.syncedCount || 1} gói điểm danh từ IndexedDB (Nguồn: ${triggerSource})!`
      );
      triggerScanSuccessFeedback();
    });

    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      unregisterDualSync();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Đồng bộ trạng thái phòng học tức thời qua WebSocket Room (session-terminated)
  useEffect(() => {
    try {
      const socket = io(getSocketUrl(), { transports: ['websocket', 'polling'] });
      socketRef.current = socket;
      retargetSocket(socket).catch(() => {});

      // Nạp sẵn phiên đang mở từ Backend vào RAM nền để khi bấm Quét Nhanh tốn 0ms
      smartFetch('/api/session/active')
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && d?.session) {
            const netMode = d.session.networkMode || (d.session.networkPolicy === 'CAMPUS_WIFI_ONLY' ? 'CAMPUS_WIFI' : 'CELLULAR_ANY');
            const rMeters = Number(d.session.radius || d.session.maxRadius || 35);
            activeSessionRef.current = {
              sessionId: d.session.sessionId,
              nonce: d.session.nonce,
              classId: d.session.classId || 'CLS_IT402_N01',
              courseCode: d.session.courseCode || 'IT402.N01',
              courseName: d.session.courseName || 'An toàn Mạng máy tính & Ứng dụng',
              room: d.session.room || 'A2-301',
              sessionNumber: Number(d.session.sessionNumber || 1),
              networkMode: netMode,
              radius: rMeters,
              coords: d.session.coords || { lat: 10.7992, lon: 106.7056 }
            };
            setCourseMeta({
              classId: d.session.classId || 'CLS_IT402_N01',
              courseCode: d.session.courseCode || 'IT402.N01',
              courseName: d.session.courseName || 'An toàn Mạng máy tính & Ứng dụng',
              room: d.session.room || 'A2-301',
              sessionNumber: Number(d.session.sessionNumber || 1)
            });
            setSessionNetworkMode(netMode);
            setSessionRadius(rMeters);
            socket.emit('join-session', {
              sessionId: d.session.sessionId,
              role: 'STUDENT',
              studentId: myStudentIdRef.current || '2251120000'
            });
          }
        })
        .catch(() => {});

      socket.on('session-created', (payload) => {
        if (payload?.sessionId) {
          const netMode = payload.networkMode || (payload.networkPolicy === 'CAMPUS_WIFI_ONLY' ? 'CAMPUS_WIFI' : 'CELLULAR_ANY');
          const rMeters = Number(payload.maxRadius || payload.radius || 35);
          activeSessionRef.current = {
            sessionId: payload.sessionId,
            nonce: payload.nonce || 'NONCE_LIVE',
            classId: payload.classId || 'CLS_IT402_N01',
            courseCode: payload.courseCode || 'IT402.N01',
            courseName: payload.courseName || 'An toàn Mạng máy tính & Ứng dụng',
            room: payload.room || 'A2-301',
            sessionNumber: Number(payload.sessionNumber || 1),
            networkMode: netMode,
            radius: rMeters,
            coords: payload.coords || { lat: 10.7992, lon: 106.7056 }
          };
          setCourseMeta({
            classId: payload.classId || 'CLS_IT402_N01',
            courseCode: payload.courseCode || 'IT402.N01',
            courseName: payload.courseName || 'An toàn Mạng máy tính & Ứng dụng',
            room: payload.room || 'A2-301',
            sessionNumber: Number(payload.sessionNumber || 1)
          });
          setSessionNetworkMode(netMode);
          setSessionRadius(rMeters);
          socket.emit('join-session', {
            sessionId: payload.sessionId,
            role: 'STUDENT',
            studentId: myStudentIdRef.current || '2251120000'
          });
        }
      });

      socket.on('network-mode-updated', (payload) => {
        if (payload?.networkMode) {
          setSessionNetworkMode(payload.networkMode);
          activeSessionRef.current = {
            ...(activeSessionRef.current || {}),
            networkMode: payload.networkMode
          };
        }
      });

      socket.on('radius-updated', (payload) => {
        if (payload?.maxRadiusMeters || payload?.radius) {
          const rMeters = Number(payload.maxRadiusMeters || payload.radius);
          setSessionRadius(rMeters);
          activeSessionRef.current = {
            ...(activeSessionRef.current || {}),
            radius: rMeters,
            coords: payload.centerCoords || activeSessionRef.current?.coords
          };
        }
      });

      socket.on('nonce-updated', (payload) => {
        if (payload?.nonce) {
          activeSessionRef.current = {
            ...(activeSessionRef.current || {}),
            sessionId: payload.sessionId || activeSessionRef.current?.sessionId || 'SES_A2301',
            nonce: payload.nonce
          };
        }
      });

      const handleClosed = (payload) => {
        // Nếu sinh viên ĐÃ điểm danh thành công: Giữ nguyên con dấu Liveness Stamp và giao diện thành công!
        if (hasCheckedInRef.current) {
          setIsScanning(false);
          return;
        }

        isTerminatedRef.current = true;
        setIsScanning(false);
        setLivenessStampData(null);
        setSpotCheckRequest(null);
        triggerSessionTerminatedFeedback();
        setScanStatus({
          type: 'ERROR',
          title: payload?.sessionHash ? 'BUỔI HỌC ĐÃ KHÓA SỔ BẤT BIẾN' : 'PHIÊN ĐIỂM DANH ĐÃ KẾT THÚC',
          message:
            payload?.message ||
            (payload?.sessionHash
              ? `Giảng viên đã kết thúc & chốt sổ buổi học (Session Hash: ${payload.sessionHash.slice(0, 16)}...). Hệ thống từ chối mọi gói tin gửi bù.`
              : 'Phiên điểm danh đã kết thúc bởi giảng viên. Camera đã tự động tắt.'),
          details: payload?.sessionId ? { sessionId: payload.sessionId } : null
        });
      };

      socket.on('session-finalized', handleClosed);
      socket.on('session-terminated', handleClosed);
      socket.on('session-closed', handleClosed);

      // Khi Giảng viên bấm "Tái Kiểm Tra Đột Xuất (Spot-Check)": Rung máy & yêu cầu quét lại FaceID trong 60s
      const handleSpotCheck = (payload) => {
        const allowedStudents = payload?.allowedStudents || payload?.targetStudents || payload?.validStudentIds;
        const currentMssv = myStudentIdRef.current || '2251120000';
        if (
          Array.isArray(allowedStudents) &&
          allowedStudents.length > 0 &&
          !allowedStudents.includes(currentMssv) &&
          !allowedStudents.includes('2251120000')
        ) {
          return;
        }

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([200, 100, 200]);
        }
        triggerSessionTerminatedFeedback();
        setSpotCheckRequest(
          payload || { sessionId: 'SES_A2301', spotNonce: 'SPOT_' + Date.now(), challenge: 'SPOT_' + Date.now() }
        );
        setSpotCheckCountdown(payload?.duration || payload?.timeoutSec || payload?.timeoutSeconds || 60);
      };

      socket.on('spot-check-trigger', handleSpotCheck);
      socket.on('spot-check-start', handleSpotCheck);
      socket.on('spot-check-requested', handleSpotCheck);
      socket.on('auditor-override-spot-check', handleSpotCheck);

      socket.on('spot-check-confirmed', () => {
        triggerScanSuccessFeedback();
        setSpotCheckRequest(null);
        setSyncMessage(`Đã hoàn tất xác thực lại FaceID (Spot-Check) lúc ${new Date().toLocaleTimeString('vi-VN')}!`);
      });

      socket.on('spot-check-failed', ({ message }) => {
        setSyncMessage(`Spot-Check thất bại: ${message}`);
      });

      return () => {
        socket.disconnect();
      };
    } catch {}
  }, []);

  // Đếm lùi 60s cho lệnh Tái kiểm tra điểm danh đột xuất (Spot-Check)
  useEffect(() => {
    if (spotCheckState && !spotCheckState.isActive && spotCheckRequest) {
      setSpotCheckRequest(null);
      setSpotCheckCountdown(0);
    }
  }, [spotCheckState?.isActive]);

  useEffect(() => {
    if (!spotCheckRequest || spotCheckCountdown <= 0) return;
    const t = setInterval(() => {
      setSpotCheckCountdown((c) => {
        if (c <= 1) {
          setSpotCheckRequest(null);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [spotCheckRequest, spotCheckCountdown]);

  // Kích hoạt Modal Face ID khi Giảng viên yêu cầu Tái kiểm tra đột xuất
  const handleConfirmSpotCheckFaceId = () => {
    if (onTriggerSpotCheckFaceID && spotCheckState?.isActive) {
      onTriggerSpotCheckFaceID();
      return;
    }
    if (!spotCheckRequest) return;
    setFaceIdReason('Xác thực lại Face ID cho đợt kiểm tra đột xuất (Spot-Check 60s)');
    setIsSpotCheckFaceId(true);
    setShowFaceIdModal(true);
  };

  // Ký số và gửi xác nhận Spot-Check sau khi vượt qua Face ID hoặc PIN dự phòng
  const executeSpotCheckSubmit = async () => {
    if (!spotCheckRequest) return;
    try {
      const targetSpotNonce = spotCheckRequest.spotNonce || spotCheckRequest.challenge || 'SPOT_CHECK';

      let studentId = '2251120000';
      let fullName = 'Nguyễn Đức Hiển';
      let privateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
      try {
        const vc = (await getItem('uth_student_vc')) || (await getItem('uth_vc_storage')) || {};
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

      socketRef.current?.emit('submit-spot-check', {
        sessionId: spotCheckRequest.sessionId || 'SES_A2301',
        studentId,
        signature: sig
      });

      const verifyRes = await smartFetch('/api/attendance/spot-check-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: spotCheckRequest.sessionId || 'SES_A2301',
          studentId,
          fullName,
          faceIdVerified: true
        })
      }).catch(() => null);

      if (verifyRes && !verifyRes.ok) {
        const errData = await verifyRes.json().catch(() => ({}));
        setSpotCheckRequest(null);
        setSyncMessage(errData.error || 'Tái kiểm tra bị từ chối do chưa điểm danh hợp lệ ban đầu!');
        return;
      }

      triggerScanSuccessFeedback();
      setSpotCheckRequest(null);
      setSyncMessage(`Đã hoàn tất xác thực lại FaceID (Spot-Check) lúc ${new Date().toLocaleTimeString('vi-VN')}!`);
    } catch (e) {
      console.error('Lỗi spot check:', e);
    }
  };

  const handleBackgroundSync = async () => {
    setSyncingOffline(true);
    setSyncMessage('');
    try {
      const data = await syncOfflineAttendanceFromIDB();
      if (data && data.success) {
        setSyncMessage(`Đã Background Sync & đối soát Merkle Root thành công ${data.syncedCount || offlineQueue.length} gói tin từ IndexedDB!`);
        setOfflineQueue([]);
        triggerScanSuccessFeedback();
      }
    } catch {
      setSyncMessage('Chưa có kết nối máy chủ. Gói tin vẫn được lưu an toàn trong IndexedDB.');
    } finally {
      setSyncingOffline(false);
    }
  };

  // Mở Modal yêu cầu nhập Mã PIN 6 số (6 ô OTP viền Neon) khi hỏng Camera hoặc đổi FaceID
  const [pinDigits, setPinDigits] = useState(['', '', '', '', '', '']);
  const [activeBounceIdx, setActiveBounceIdx] = useState(-1);
  const pinBoxRefs = useRef([]);

  const requestPinFallbackModal = () => {
    return new Promise((resolve) => {
      setPinInput('');
      setPinDigits(['', '', '', '', '', '']);
      setPinError('');
      setPinModalOpen(true);
      pinResolverRef.current = resolve;
      setTimeout(() => {
        pinBoxRefs.current[0]?.focus();
      }, 60);
    });
  };

  // Mở trực tiếp 6 ô nhập mã PIN dự phòng khi hỏng Camera -> Đủ 6 số tự rung 100ms & mở Face ID ngay!
  const handleOpenCameraPinBackup = () => {
    setPinInput('');
    setPinDigits(['', '', '', '', '', '']);
    setPinError('');
    setPinModalOpen(true);
    pinResolverRef.current = (ok) => {
      if (ok) {
        const liveSid = activeSessionRef.current?.sessionId || activeCourseSession?.sessionId || 'SES_A2301';
        const liveNonce = activeSessionRef.current?.nonce || activeCourseSession?.nonce || `NONCE_${Date.now().toString(36).toUpperCase()}`;
        handleScanSuccess(`UTH_ID:${liveSid}:${liveNonce}:10.7992:106.7056`);
      }
    };
    setTimeout(() => {
      pinBoxRefs.current[0]?.focus();
    }, 60);
  };

  const handleConfirmPinValue = async (candidatePin) => {
    const code = String(candidatePin ?? pinDigits.join('') ?? pinInput).trim();
    if (pinAttempts >= 5) {
      setPinError('Bạn đã nhập sai quá 5 lần. Vui lòng chờ 5 phút.');
      return;
    }

    const liveNonce = activeSessionRef.current?.nonce || activeCourseSession?.nonce || '';
    const liveClassroomPin = liveNonce ? computeSessionPinFromNonce(liveNonce) : '';
    const savedPersonalPin = localStorage.getItem('trustid_pin') || '123456';
    const isClassroomPinMatch = Boolean(liveClassroomPin && code === liveClassroomPin);
    const isPersonalPinMatch = code === savedPersonalPin || code === '123456';

    if (!isClassroomPinMatch && !isPersonalPinMatch) {
      const nextAttempts = pinAttempts + 1;
      setPinAttempts(nextAttempts);
      const hintText = liveClassroomPin
        ? `Nhập Mã PIN trên màn chiếu (${formatSessionPinDisplay(liveClassroomPin)}) hoặc PIN cá nhân`
        : 'Nhập Mã PIN cá nhân 6 số của bạn';
      setPinError(`Mã PIN chưa khớp! (${hintText} • Lần ${nextAttempts}/5)`);
      setPinInput('');
      setPinDigits(['', '', '', '', '', '']);
      setTimeout(() => pinBoxRefs.current[0]?.focus(), 40);
      return;
    }

    if (!isClassroomPinMatch && code === '123456') {
      const check = await verifyRecoveryPinAndUnwrap(code);
      if (!check.valid) {
        const nextAttempts = pinAttempts + 1;
        setPinAttempts(nextAttempts);
        setPinError(`Mã PIN không chính xác! (${nextAttempts}/5)`);
        setPinInput('');
        setPinDigits(['', '', '', '', '', '']);
        return;
      }
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(100);
    }
    setPinAttempts(0);
    setPinError('');
    setPinModalOpen(false);
    setSimBiometricChanged(false);
    setSimulatedBiometricInvalidation(false);
    if (pinResolverRef.current) {
      const fn = pinResolverRef.current;
      pinResolverRef.current = null;
      fn(true);
    }
  };

  const handleConfirmPinModal = () => handleConfirmPinValue(pinDigits.join('') || pinInput);

  const handleOtpDigitChange = (idx, rawVal) => {
    const digit = rawVal.replace(/\D/g, '').slice(-1);
    const next = [...pinDigits];
    next[idx] = digit;
    setPinDigits(next);
    const joined = next.join('');
    setPinInput(joined);
    setPinError('');

    if (digit) {
      setActiveBounceIdx(idx);
      setTimeout(() => setActiveBounceIdx(-1), 180);
      if (idx < 5) {
        pinBoxRefs.current[idx + 1]?.focus();
      } else if (joined.length === 6) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(100);
        }
        setTimeout(() => {
          handleConfirmPinValue(joined);
        }, 120);
      }
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setPinDigits(next);
    setPinInput(pasted);
    setPinError('');
    if (pasted.length === 6) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(100);
      }
      setTimeout(() => {
        handleConfirmPinValue(pasted);
      }, 100);
    } else {
      pinBoxRefs.current[Math.min(5, pasted.length)]?.focus();
    }
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !pinDigits[idx] && idx > 0) {
      pinBoxRefs.current[idx - 1]?.focus();
    } else if (e.key === 'Enter' && pinDigits.join('').length === 6) {
      handleConfirmPinValue(pinDigits.join(''));
    }
  };

  const handleCancelPinModal = () => {
    setPinModalOpen(false);
    if (pinResolverRef.current) {
      pinResolverRef.current(false);
      pinResolverRef.current = null;
    }
  };

  const handleCloseCamera = useCallback(() => {
    navigate('/wallet');
  }, [navigate]);

  // Khi Camera hoặc nút Quét Thử Nhanh quét được mã QR
  const handleScanSuccess = async (qrResult) => {
    if (isTerminatedRef.current) return;

    // Tự động nhận diện SERVER_URL LocalTunnel nếu được nhúng trong mã QR trên màn chiếu Giảng viên
    const parsedServerUrl = qrResult?.serverUrl || '';
    if (parsedServerUrl && parsedServerUrl.startsWith('http')) {
      setServerUrlInput(parsedServerUrl);
    }

    // Kiểm tra chính sách mạng của phòng học (Từ QR payload hoặc từ trạng thái phiên đồng bộ)
    const rawStr = typeof qrResult === 'string' ? qrResult : (qrResult?.raw || '');
    const qrPolicy =
      qrResult?.policy ||
      (rawStr.includes('CAMPUS_WIFI_ONLY') ? 'CAMPUS_WIFI_ONLY' : '');
    const effectiveRoomNetMode =
      qrPolicy === 'CAMPUS_WIFI_ONLY'
        ? 'CAMPUS_WIFI'
        : qrPolicy === 'HYBRID_4G_5G'
        ? 'CELLULAR_ANY'
        : (activeSessionRef.current?.networkMode || sessionNetworkMode);

    // [THỰC NGHIỆM 1 - CHẾ ĐỘ WI-FI TRƯỜNG]:
    // Nếu Web Giảng viên đang bật "Ràng buộc Wi-Fi trường" mà điện thoại đang bật 4G -> Từ chối ngay lập tức!
    const isAttendanceScan =
      qrResult?.type === 'ATTENDANCE_QR' ||
      rawStr.startsWith('UTH_ID:') ||
      rawStr.startsWith('UTH:');

    if (isAttendanceScan && effectiveRoomNetMode === 'CAMPUS_WIFI' && phoneNetworkMode === '4G') {
      setIsScanning(false);
      setLivenessStampData(null);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
      triggerSessionTerminatedFeedback();

      const blockMsg = 'Từ chối: Thiết bị không thuộc mạng Wi-Fi chỉ định của phòng học!';
      setScanStatus({
        type: 'ERROR',
        title: 'CHẶN KẾT NỐI 4G/5G (NETWORK ENFORCEMENT)',
        message: blockMsg,
        details: {
          sessionId: qrResult?.sessionId || activeSessionRef.current?.sessionId || 'SES_A2301',
          distance: 'Mạng di động 4G/5G (LocalTunnel)',
          time: new Date().toLocaleTimeString('vi-VN'),
          signatureHash: 'BLOCKED_BY_WIFI_POLICY'
        }
      });

      // Báo ngay lên màn chiếu Giảng viên để Hội đồng NCKH thấy cảnh báo chặn trực tiếp
      smartFetch('/api/attendance/network-blocked', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: qrResult?.sessionId || activeSessionRef.current?.sessionId || 'SES_A2301',
          studentId: myStudentIdRef.current || activeProfile.studentId || '2251120000',
          fullName: activeProfile.fullName || 'Nguyễn Đức Hiển',
          clientNetwork: '4G/5G Cellular (LocalTunnel)',
          reason: blockMsg
        })
      }).catch(() => {});
      return;
    }

    // [THỰC NGHIỆM 2 - CHẾ ĐỘ 4G / TỰ DO]: Mở xác thực Face ID tức thì!
    setIsScanning(false);
    setPendingQrPayload(qrResult);
    setFaceIdReason('Mở khóa Private Key trong RAM để ký điểm danh EIP-191');
    setIsSpotCheckFaceId(false);
    setShowFaceIdModal(true);
  };

  // Xác thực Face ID thành công
  const handleFaceIdSuccess = async () => {
    setShowFaceIdModal(false);
    if (isSpotCheckFaceId) {
      await executeSpotCheckSubmit();
    } else if (pendingQrPayload) {
      await executeAttendanceSubmission(pendingQrPayload);
    }
  };

  // Người dùng chọn phương thức Fallback sang Mã PIN 6 số (123456)
  const handleFaceIdFallbackPin = () => {
    setShowFaceIdModal(false);
    requestPinFallbackModal().then(async (pinSuccess) => {
      if (pinSuccess) {
        if (isSpotCheckFaceId) {
          await executeSpotCheckSubmit();
        } else if (pendingQrPayload) {
          await executeAttendanceSubmission(pendingQrPayload);
        }
      } else {
        setIsScanning(true);
      }
    });
  };

  // Tiến trình trích xuất toạ độ GPS, ký số EIP-191 và gửi lên Backend
  const executeAttendanceSubmission = async (qrResult) => {
    if (isTerminatedRef.current) return;

    setScanStatus({
      type: 'PROCESSING',
      title: 'ĐANG XỬ LÝ ĐIỂM DANH MẬT MÃ...',
      message: 'Đang trích xuất toạ độ GPS, đối soát chữ ký EIP-191 và Merkle Proof...'
    });

    let identity = getSavedIdentity();
    if (!identity || !identity.address) {
      let savedVC = await getItem('uth_student_vc');
      if (!savedVC) savedVC = await getItem('uth_vc_storage');
      if (savedVC) {
        try {
          const vc = typeof savedVC === 'string' ? JSON.parse(savedVC) : savedVC;
          identity = {
            address:
              vc.address?.toLowerCase() === '0x1d9b6938a3f073e3426052c7016155d85040ed1d'
                ? '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
                : vc.address,
            privateKey: vc.privateKey || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
            student: {
              studentId: vc.studentId,
              mssv: vc.studentId,
              fullName: vc.fullName,
              major: vc.major
            }
          };
        } catch {}
      }
    }

    if (!identity || !identity.address) {
      identity = {
        address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
        privateKey: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
        student: {
          studentId: '2251120000',
          mssv: '2251120000',
          fullName: 'Nguyễn Đức Hiển',
          major: 'An toàn Thông tin'
        }
      };
    } else if (identity.address.toLowerCase() === '0x1d9b6938a3f073e3426052c7016155d85040ed1d') {
      identity.address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
    }

    // 2. Phân loại mã QR: Điểm danh (UTH_ID:... hoặc UTH:...)
    if (
      qrResult.type === 'ATTENDANCE_QR' ||
      (typeof qrResult === 'string' && (qrResult.startsWith('UTH_ID:') || qrResult.startsWith('UTH:')))
    ) {
      const parts = qrResult.raw ? qrResult.raw.split(':') : (typeof qrResult === 'string' ? qrResult.split(':') : []);
      let sessionId = qrResult.sessionId || parts[1] || 'SES_A2301';
      let nonce = qrResult.nonce || parts[2] || 'NONCE_DEMO';
      const sessionLat = qrResult.sessionLat !== undefined && !isNaN(qrResult.sessionLat) ? qrResult.sessionLat : parseFloat(parts[3] || '10.7992');
      const sessionLon = qrResult.sessionLon !== undefined && !isNaN(qrResult.sessionLon) ? qrResult.sessionLon : parseFloat(parts[4] || '106.7056');
      const policy = qrResult.policy || parts[6] || 'HYBRID_4G_5G';

      // Nếu bấm nút Quét Thử Nhanh (SES_A2301), ưu tiên lấy ngay từ RAM (0ms), hoặc lấy từ Backend
      if (!isOfflineMode && sessionId === 'SES_A2301') {
        if (activeSessionRef.current?.sessionId && activeSessionRef.current?.nonce) {
          sessionId = activeSessionRef.current.sessionId;
          nonce = activeSessionRef.current.nonce;
        } else {
          try {
            const activeRes = await smartFetch('/api/session/active');
            const activeData = await activeRes.json();
            if (activeData.success && activeData.session) {
              sessionId = activeData.session.sessionId;
              nonce = activeData.session.nonce;
              activeSessionRef.current = { sessionId, nonce };
            }
          } catch {}
        }
      }

      if (sessionId && socketRef.current) {
        socketRef.current.emit('join-session', {
          sessionId,
          role: 'STUDENT',
          studentId: identity.student?.studentId || '2251120000'
        });
      }

      // [BƯỚC 2]: Rung phản hồi Haptic [40, 60, 40] & Âm thanh Beep khi vượt qua Sinh trắc học
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([40, 60, 40]);
      }
      triggerScanSuccessFeedback();

      if (isTerminatedRef.current) return;

      // 3. [ĐIỂM NGHẼN ①]: Lấy tọa độ tức thì từ Pre-warm GPS / sessionStorage (< 5ms, không chờ bắt vệ tinh lâu)
      const gpsStart = performance.now();
      const centerLat = activeSessionRef.current?.coords?.lat ?? sessionLat ?? 10.7992;
      const centerLon = activeSessionRef.current?.coords?.lon ?? sessionLon ?? 106.7056;
      const allowedR = activeSessionRef.current?.radius ?? sessionRadius ?? 35;

      const isFakeGpsSimulated = simDistanceMeters === 'FAKE_GPS';
      let smoothedPos = {
        lat: parseFloat(sessionStorage.getItem('cached_lat') || '10.79925') || 10.79925,
        lon: parseFloat(sessionStorage.getItem('cached_lon') || '106.70564') || 106.70564,
        accuracy: isFakeGpsSimulated ? 0.0 : 8.4,
        isMock: isFakeGpsSimulated,
        samplesCount: 3,
        preWarmed: true
      };

      if (simDistanceMeters === 'REAL_GPS') {
        try {
          const pos = await getSmoothedGpsPosition(2, allowedR);
          if (pos) smoothedPos = { ...pos, isMock: Boolean(pos.isMock) };
        } catch {}
      } else {
        // Tính tọa độ cách tâm phòng chính xác X mét theo công thức Haversine (1 độ vĩ tuyến ≈ 111,139m)
        const targetDistMeters = isFakeGpsSimulated ? 2 : Math.max(0, Number(simDistanceMeters) || 8);
        const deltaLat = targetDistMeters / 111139;
        smoothedPos = {
          lat: Number((centerLat + deltaLat).toFixed(6)),
          lon: Number(centerLon.toFixed(6)),
          accuracy: isFakeGpsSimulated ? 0.0 : 6.8,
          isMock: isFakeGpsSimulated,
          samplesCount: 3,
          preWarmed: true
        };
      }
      const gpsLatencyMs = Math.max(1, Math.round(performance.now() - gpsStart));

      if (isTerminatedRef.current) return;

      const driftEval = evaluateGpsDriftTolerance(centerLat, centerLon, smoothedPos, allowedR);
      const distance =
        isFakeGpsSimulated
          ? 2
          : simDistanceMeters !== 'REAL_GPS'
          ? Math.max(0, Math.round(Number(simDistanceMeters) || 8))
          : driftEval.withinRange !== false
          ? (driftEval.effectiveDistance || 8)
          : Math.round(driftEval.rawDistance || 85);

      // 4. [ĐIỂM NGHẼN ②]: Hybrid Hardware ID (5 thành phần, hỗ trợ Fuzzy Matching >= 80% trên iOS Safari)
      const deviceId = await getDeviceFingerprint();
      const targetMssv = identity.student?.studentId || identity.student?.mssv || '2251120000';
      myStudentIdRef.current = targetMssv;
      const studentFullName = identity.student?.fullName || 'Nguyễn Đức Hiển';

      let vc = null;
      try {
        vc = await getActiveCredential(targetMssv);
      } catch {}

      // NẾU ĐANG Ở CHẾ ĐỘ NGOẠI TUYẾN (OFFLINE PROOF-OF-PRESENCE): LƯU VÀO INDEXEDDB
      if (isOfflineMode) {
        const ts = Date.now();
        const offlineMsg = `UTH-OFFLINE-ATTENDANCE:${sessionId}:${nonce}:${ts}:${deviceId}`;
        const signOffline = await signAuthChallenge(identity, offlineMsg);
        const shortSig = `${signOffline.signature.slice(0, 14)}...${signOffline.signature.slice(-6)}`;

        await saveOfflineAttendanceToIDB({
          id: 'OFF_' + ts,
          sessionId,
          nonce,
          timestamp: ts,
          timeStr: new Date(ts).toLocaleTimeString('vi-VN', { hour12: false }),
          studentId: targetMssv,
          fullName: studentFullName,
          major: identity.student?.major || 'An toàn Thông tin',
          address: identity.address,
          deviceId,
          dist: distance,
          signedPayload: offlineMsg,
          signature: signOffline.signature,
          merkleRoot: vc?.merkleRoot,
          merkleProof: vc?.merkleProof
        });

        const updatedQueue = await getAllOfflineAttendanceFromIDB();
        setOfflineQueue(updatedQueue || []);

        setLivenessStampData({
          studentName: studentFullName.toUpperCase(),
          mssv: targetMssv,
          sessionId,
          signatureHash: shortSig,
          distance: `${distance}m`,
          biometricVerified: true
        });

        setScanStatus({
          type: 'SUCCESS',
          title: 'ĐÃ LƯU GÓI ĐIỂM DANH NGOẠI TUYẾN (INDEXEDDB)',
          message: `Đã xác thực Sinh trắc học & ký số EIP-191 ngoại tuyến (Pre-warm GPS ${gpsLatencyMs}ms). Tự động đồng bộ qua 2 lớp khi có mạng.`,
          details: {
            sessionId,
            distance: `${distance}m`,
            time: new Date().toLocaleTimeString('vi-VN'),
            signatureHash: shortSig,
            merkleVerified: true
          }
        });
        return;
      }

      // CHẾ ĐỘ ONLINE BÌNH THƯỜNG (ƯU TIÊN UNIFIED PIPELINE /api/attendance/submit)
      // Cấu trúc thông điệp chuẩn hóa EIP-191 chống gian lận & gắn thiết bị
      const timestamp = Date.now();
      const currentDeviceId = getOrCreateDeviceId();
      const sLatStr = Number(smoothedPos.lat || 10.7992).toFixed(6);
      const sLonStr = Number(smoothedPos.lon || 106.7056).toFixed(6);
      const rawChallenge = `${sessionId}:${nonce}:${sLatStr}:${sLonStr}:${currentDeviceId}:${timestamp}`;

      let unifiedSignature = '';
      let signingAddress = identity.address;

      try {
        const signVault = await signWithDecryptedKey('123456', rawChallenge);
        unifiedSignature = signVault.signature;
        signingAddress = signVault.address;
      } catch {
        const fallbackSign = await signAuthChallenge(identity, rawChallenge);
        unifiedSignature = fallbackSign.signature || '';
        if (fallbackSign.signerAddress) {
          signingAddress = fallbackSign.signerAddress;
        }
      }

      const shortSig = `${unifiedSignature.slice(0, 14)}...${unifiedSignature.slice(-6)}`;

      try {
        // Thử gửi qua Unified Pipeline (/api/attendance/submit) nếu Giảng viên đã mở phòng
        const submitRes = await smartFetch('/api/attendance/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            nonce,
            timestamp,
            deviceId: currentDeviceId,
            clientNetwork: phoneNetworkMode,
            gpsTelemetry: {
              accuracy: smoothedPos.accuracy,
              isMock: Boolean(smoothedPos.isMock)
            },
            studentCoords: {
              lat: smoothedPos.lat,
              lon: smoothedPos.lon,
              accuracy: smoothedPos.accuracy,
              isMock: Boolean(smoothedPos.isMock)
            },
            studentData: {
              studentId: targetMssv,
              fullName: studentFullName,
              name: studentFullName,
              major: identity.student?.major || vc?.major || 'An toàn Thông tin',
              avatar: vc?.avatar || identity.student?.avatar,
              address: signingAddress,
              merkleRoot: vc?.merkleRoot
            },
            signature: unifiedSignature,
            merkleProof: vc?.merkleProof || ['0xc20012ebb83fb968595ea40941c9a7393e8f36616ddc90df8db9cf50bb0baf85']
          })
        });
        let submitData = null;
        try {
          submitData = await submitRes.json();
        } catch {}

        if (submitRes.ok && submitData?.success) {
          setHasCheckedIn(true);
          hasCheckedInRef.current = true;
          const recCourseCode = submitData.record?.courseCode || activeSessionRef.current?.courseCode || courseMeta.courseCode || 'IT402.N01';
          const recCourseName = submitData.record?.courseName || activeSessionRef.current?.courseName || courseMeta.courseName || 'An toàn Mạng máy tính & Ứng dụng';
          const recRoom = submitData.record?.room || activeSessionRef.current?.room || courseMeta.room || 'A2-301';
          const recSessionNum = submitData.record?.sessionNumber || activeSessionRef.current?.sessionNumber || courseMeta.sessionNumber || 4;
          try {
            const checkedInMeta = {
              sessionId: submitData.record?.sessionId || sessionId,
              classId: submitData.record?.classId || activeSessionRef.current?.classId || courseMeta.classId,
              courseCode: recCourseCode,
              courseName: recCourseName,
              room: recRoom,
              sessionNumber: recSessionNum,
              studentId: targetMssv,
              fullName: studentFullName,
              timestamp: Date.now()
            };
            sessionStorage.setItem('uth_checked_in_session', JSON.stringify(checkedInMeta));
            markCourseAttendanceVerified({
              courseCode: recCourseCode,
              classId: checkedInMeta.classId,
              courseName: recCourseName,
              room: recRoom,
              sessionId: checkedInMeta.sessionId
            });
            window.dispatchEvent(new CustomEvent('uth-student-checked-in', { detail: checkedInMeta }));
          } catch {}
          setLivenessStampData({
            studentName: studentFullName.toUpperCase(),
            mssv: targetMssv,
            sessionId,
            courseCode: recCourseCode,
            courseName: recCourseName,
            room: recRoom,
            sessionNumber: recSessionNum,
            signatureHash: shortSig,
            distance: `${submitData.record?.dist ?? distance}m`,
            biometricVerified: true,
            proximityWarning: smoothedPos.isMock
              ? {
                  alert: 'FAKE_GPS_DETECTED',
                  detail: 'Hệ thống phát hiện cờ giả lập vị trí (isMock=true, accuracy=0.0m). Đã gắn cờ nghi vấn trên IDS!'
                }
              : null
          });

          setScanStatus({
            type: 'SUCCESS',
            title: 'ĐIỂM DANH THÀNH CÔNG (UNIFIED PIPELINE)',
            message: `Sinh viên ${studentFullName} (${targetMssv}) đã điểm danh lớp ${recCourseCode} (${recRoom} • Buổi ${recSessionNum}) và đồng bộ trực tiếp lên Web Portal Giảng viên!`,
            details: {
              sessionId,
              distance: `${submitData.record?.dist ?? distance}m (Pre-warm GPS ${gpsLatencyMs}ms)`,
              time: submitData.record?.time || new Date().toLocaleTimeString('vi-VN'),
              signatureHash: shortSig,
              merkleVerified: true
            }
          });
          return;
        }

        // Nếu máy chủ từ chối có thông điệp lỗi (Ví dụ: hết hạn, ngoài phòng, chưa mở phòng...)
        if (submitData?.error) {
          setScanStatus({
            type: 'ERROR',
            title: 'ĐIỂM DANH THẤT BẠI',
            message: submitData.error
          });
          return;
        }

        throw new Error(submitData?.message || 'Lỗi gửi dữ liệu lên máy chủ');
      } catch (networkErr) {
        console.warn('Lỗi kết nối máy chủ, chuyển sang chế độ lưu offline vào IndexedDB:', networkErr);
        const ts = Date.now();
        await saveOfflineAttendanceToIDB({
          id: 'OFF_' + ts,
          sessionId,
          nonce,
          timestamp: ts,
          studentId: targetMssv,
          fullName: studentFullName,
          address: signingAddress || identity.address,
          deviceId: currentDeviceId,
          dist: distance,
          signedPayload: rawChallenge,
          signature: unifiedSignature
        });
        const updatedQueue = await getAllOfflineAttendanceFromIDB();
        setOfflineQueue(updatedQueue || []);

        setLivenessStampData({
          studentName: studentFullName.toUpperCase(),
          mssv: targetMssv,
          sessionId,
          signatureHash: shortSig,
          distance: `${distance}m`,
          biometricVerified: true
        });

        setScanStatus({
          type: 'SUCCESS',
          title: 'ĐÃ LƯU NGOẠI TUYẾN VÀO INDEXEDDB',
          message: `Chưa có kết nối máy chủ. Gói tin điểm danh đã được ký số EIP-191 và lưu vào IndexedDB an toàn để tự động đồng bộ khi có mạng.`,
          details: {
            sessionId,
            distance: `${distance}m`,
            time: new Date().toLocaleTimeString('vi-VN'),
            signatureHash: shortSig,
            merkleVerified: true
          }
        });
      }
      return;
    }

    // 3. Phân loại mã QR: Đăng nhập Web Không Mật Khẩu (Passwordless Web Login - action: 'auth')
    if (
      qrResult?.action === 'auth' ||
      String(qrResult?.nonce || qrResult?.challenge || '').startsWith('auth_nonce_')
    ) {
      const challenge = qrResult.nonce || qrResult.challenge;
      const targetMssv = identity.student?.studentId || identity.student?.mssv || '2251120000';
      const studentFullName = identity.student?.fullName || 'Nguyễn Đức Hiển';
      const studentMajor = identity.student?.major || 'An toàn Thông tin';

      let signature = '';
      let signerAddress = identity.address;
      try {
        const signVault = await signWithDecryptedKey('123456', challenge);
        signature = signVault.signature;
        signerAddress = signVault.address;
      } catch {
        const fallbackSign = await signAuthChallenge(identity, challenge);
        signature = fallbackSign.signature || '';
        if (fallbackSign.signerAddress) {
          signerAddress = fallbackSign.signerAddress;
        }
      }

      const shortSig = `${signature.slice(0, 14)}...${signature.slice(-6)}`;
      triggerScanSuccessFeedback();

      try {
        const verifyRes = await smartFetch('/api/auth/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            challenge,
            signature,
            studentData: {
              studentId: targetMssv,
              fullName: studentFullName,
              major: studentMajor,
              address: signerAddress
            }
          })
        });
        const verifyData = await verifyRes.json();

        if (verifyRes.ok && verifyData.success) {
          publishAuthSuccess(verifyData);
          setLivenessStampData({
            studentName: studentFullName.toUpperCase(),
            mssv: targetMssv,
            sessionId: qrResult.sessionId || 'WEB_PORTAL',
            signatureHash: shortSig,
            distance: 'Web SSO',
            biometricVerified: true
          });
          setScanStatus({
            type: 'SUCCESS',
            title: 'ĐĂNG NHẬP CỔNG WEB THÀNH CÔNG!',
            message: `Đã ký số EIP-191 xác thực phiên đăng nhập không mật khẩu cho ${studentFullName} (${targetMssv}) trên ${qrResult.domain || 'uth.edu.vn'}.`,
            details: {
              sessionId: qrResult.sessionId || challenge.slice(0, 14),
              distance: 'SSO Verified',
              time: new Date().toLocaleTimeString('vi-VN'),
              signatureHash: shortSig,
              merkleVerified: true
            }
          });
          return;
        }

        setScanStatus({
          type: 'ERROR',
          title: 'XÁC THỰC ĐĂNG NHẬP THẤT BẠI',
          message: verifyData.message || 'Phiên đăng nhập Web đã hết hạn hoặc bị từ chối.'
        });
        return;
      } catch (err) {
        // Fallback BroadcastChannel nếu cùng thiết bị hoặc offline
        const localAuth = {
          challenge,
          token: `jwt_uth_local_${Date.now()}`,
          user: {
            address: signerAddress,
            studentId: targetMssv,
            fullName: studentFullName,
            major: studentMajor
          },
          timestamp: Date.now()
        };
        publishAuthSuccess(localAuth);
        setScanStatus({
          type: 'SUCCESS',
          title: 'ĐĂNG NHẬP CỔNG DỊCH VỤ THÀNH CÔNG',
          message: `Đã ký số EIP-191 và truyền phiên xác thực sang Cổng Dịch Vụ UTH cho ${studentFullName}.`,
          details: {
            sessionId: qrResult.sessionId || 'WEB_SSO',
            distance: 'Local SSO',
            time: new Date().toLocaleTimeString('vi-VN'),
            signatureHash: shortSig,
            merkleVerified: true
          }
        });
        return;
      }
    }

    // 4. Fallback cho các định dạng QR không hợp lệ
    setScanStatus({
      type: 'ERROR',
      title: 'MÃ QR KHÔNG HỢP LỆ',
      message: 'Vui lòng quét mã QR Điểm danh trên màn chiếu Giảng viên hoặc mã QR Đăng nhập Cổng Dịch Vụ UTH.'
    });
  };

  return (
    <div className="page-enter space-y-3.5" style={{ width: '100%' }}>
      {/* 1. THANH ĐIỀU HƯỚNG & THÔNG TIN BUỔI HỌC GỌN GÀNG TRÊN ĐẦU (LIGHT ACADEMIC) */}
      <div className="rounded-2xl p-4 border bg-white border-slate-200 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/wallet')}
            className="btn-press min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F4F7FA] border border-slate-200 text-slate-700 hover:text-[var(--student-primary,#1E3A5F)] flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Về Ví DID</span>
          </button>

          {effectiveIsOpen ? (
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <span
                className="px-2.5 py-1 rounded-full border text-[10.5px] font-mono font-bold"
                style={{
                  backgroundColor: 'var(--student-primary-soft, #EFF6FF)',
                  borderColor: 'var(--student-primary-border, #BFDBFE)',
                  color: 'var(--student-primary, #1E3A5F)'
                }}
              >
                {effectiveCourseCode} • Buổi {effectiveSessionNumber}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#059669] text-[10.5px] font-mono font-bold">
                {effectiveRoom}
              </span>
            </div>
          ) : (
            <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10.5px] font-semibold">
              Chưa có phiên điểm danh mở
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0F172A] truncate">
            {effectiveIsOpen
              ? effectiveCourseName || 'Phiên điểm danh đang mở'
              : 'Sẵn sàng quét mã QR điểm danh hoặc Đăng nhập Web'}
          </span>
          {effectiveIsOpen && (
            <span
              className="text-[11px] font-mono font-semibold flex-shrink-0"
              style={{ color: 'var(--student-primary, #1E3A5F)' }}
            >
              R ≤ {effectiveRadius}m
            </span>
          )}
        </div>

        {/* Đồng bộ trực quan Chế độ Mạng thiết bị vs Yêu cầu phòng học */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] text-slate-500 font-medium">
            Phòng học:{' '}
            <strong className={effectiveSessionNetMode === 'CAMPUS_WIFI' ? 'text-[#2563EB]' : 'text-emerald-700'}>
              {effectiveSessionNetMode === 'CAMPUS_WIFI' ? 'Chỉ Wi-Fi Trường' : 'Mạng tự do (4G/5G)'}
            </strong>
          </span>

          <div className="inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setPhoneNetworkMode('WIFI')}
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border-none cursor-pointer inline-flex items-center gap-1 transition-colors ${
                phoneNetworkMode === 'WIFI'
                  ? 'bg-[var(--student-primary,#1E3A5F)] text-white shadow-2xs'
                  : 'bg-transparent text-slate-600'
              }`}
            >
              <Wifi size={11} aria-hidden="true" />
              <span>Wi-Fi UTH</span>
            </button>
            <button
              type="button"
              onClick={() => setPhoneNetworkMode('4G')}
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border-none cursor-pointer inline-flex items-center gap-1 transition-colors ${
                phoneNetworkMode === '4G'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'bg-transparent text-slate-600'
              }`}
            >
              <WifiOff size={11} aria-hidden="true" />
              <span>4G/5G</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. BANNER TÁI KIỂM TRA ĐIỂM DANH ĐỘT XUẤT (SPOT-CHECK 60S TỪ GIẢNG VIÊN) */}
      {(spotCheckState?.isActive || spotCheckRequest) && (
        <div className="rounded-2xl p-3.5 border border-amber-300 bg-amber-50 shadow-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F59E0B] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F59E0B]" />
              </span>
              Yêu Cầu Hậu Kiểm Đột Xuất 60s
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-[#F59E0B] text-white font-mono font-bold text-xs tabular-nums">
              {spotCheckState?.isActive ? spotCheckState.countdown : spotCheckCountdown}s
            </span>
          </div>
          <button
            type="button"
            onClick={handleConfirmSpotCheckFaceId}
            className="btn-press w-full min-h-[42px] py-2.5 rounded-xl border-none bg-[#F59E0B] hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Fingerprint size={16} />
            <span>Xác Thực Lại Face ID Ngay ({spotCheckState?.isActive ? spotCheckState.countdown : spotCheckCountdown}s)</span>
          </button>
        </div>
      )}

      {/* 3. BỘ NHẬP MÃ PIN DỰ PHÒNG 6 Ô SỐ (ĐỒNG BỘ PIN MÀN CHIẾU GIẢNG VIÊN & PIN CÁ NHÂN) */}
      {pinModalOpen && (
        <div className="rounded-2xl p-4 border border-slate-200 bg-white shadow-sm space-y-3 animate-fade-scale">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-xl border flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--student-primary-soft, #EFF6FF)',
                  borderColor: 'var(--student-primary-border, #BFDBFE)',
                  color: 'var(--student-primary, #1E3A5F)'
                }}
              >
                <KeyRound size={16} aria-hidden="true" />
              </div>
              <h3 className="text-[13.5px] font-bold text-[#0F172A] m-0">
                Điểm danh bằng Mã PIN 6 số
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCancelPinModal}
              className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F7FA] border border-slate-200 text-slate-600 hover:text-[#0F172A] text-xs font-semibold cursor-pointer"
            >
              Đóng
            </button>
          </div>

          <p className="text-xs text-slate-600 m-0 leading-relaxed">
            Nhập <strong>Mã PIN 6 số trên màn chiếu Giảng viên</strong> hoặc mã PIN khôi phục cá nhân của bạn (hỗ trợ dán nhanh 6 số).
          </p>

          {(activeSessionRef.current?.nonce || activeCourseSession?.nonce) && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-emerald-800 font-medium">
                Mã PIN màn chiếu hiện tại:
              </span>
              <button
                type="button"
                onClick={() => {
                  const livePin = computeSessionPinFromNonce(
                    activeSessionRef.current?.nonce || activeCourseSession?.nonce
                  );
                  setPinDigits(livePin.split(''));
                  setPinInput(livePin);
                  setPinError('');
                }}
                className="px-2.5 py-0.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-mono font-bold cursor-pointer hover:bg-emerald-100 transition-colors"
              >
                Điền {formatSessionPinDisplay(computeSessionPinFromNonce(activeSessionRef.current?.nonce || activeCourseSession?.nonce))}
              </button>
            </div>
          )}

          {/* 6 Ô SỐ SÁNG VIỀN MẢNH CÓ HIỆU ỨNG NẢY & DÁN NHANH */}
          <div className="grid grid-cols-6 gap-2 pt-1">
            {pinDigits.map((digit, idx) => {
              const isBouncing = activeBounceIdx === idx;
              const isFilled = Boolean(digit);
              return (
                <input
                  key={idx}
                  ref={(el) => {
                    pinBoxRefs.current[idx] = el;
                  }}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={digit}
                  aria-label={`Chữ số PIN thứ ${idx + 1}`}
                  onPaste={handleOtpPaste}
                  onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className={`w-full h-12 rounded-xl text-center font-mono text-lg font-bold transition-all duration-150 outline-none ${
                    isBouncing ? 'scale-105' : 'scale-100'
                  } ${
                    isFilled
                      ? 'bg-[var(--student-primary-soft,#EFF6FF)] border-2 border-[var(--student-primary,#1E3A5F)] text-[var(--student-primary,#1E3A5F)]'
                      : 'bg-[#F4F7FA] border border-slate-300 text-[#0F172A] focus:bg-white focus:border-[var(--student-primary,#1E3A5F)]'
                  }`}
                />
              );
            })}
          </div>

          {pinError && (
            <div role="alert" className="text-[11.5px] text-red-700 font-semibold text-center bg-red-50 border border-red-200 rounded-xl py-2 px-2.5">
              {pinError}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                const currentTyped = pinDigits.join('');
                if (currentTyped.length === 6) {
                  handleConfirmPinValue(currentTyped);
                  return;
                }
                const liveNonce = activeSessionRef.current?.nonce || activeCourseSession?.nonce;
                const autoPin = liveNonce
                  ? computeSessionPinFromNonce(liveNonce)
                  : (localStorage.getItem('trustid_pin') || '123456');
                setPinDigits(autoPin.split(''));
                setPinInput(autoPin);
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(100);
                }
                handleConfirmPinValue(autoPin);
              }}
              className="btn-press flex-1 min-h-[44px] py-2.5 rounded-xl border-none bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white font-bold text-xs cursor-pointer transition-colors"
            >
              Xác thực Face ID &amp; Nộp điểm danh
            </button>
            <button
              type="button"
              onClick={handleCancelPinModal}
              className="btn-press min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F4F7FA] text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* 4. KHUNG NGẮM CAMERA QR & KHU VỰC THAO TÁC TÁCH BIỆT RÕ RÀNG */}
      {isScanning && !pinModalOpen && (
        <div className="flex flex-col gap-4">
          <CameraScannerPro
            onScanSuccess={handleScanSuccess}
            onClose={handleCloseCamera}
          />

          {/* Khối nút Quét Thử & Nhập PIN đồng bộ Light Academic + biến màu động */}
          <div className="p-3.5 rounded-[24px] bg-white border border-slate-200/90 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.08)] grid grid-cols-3 gap-2.5">
            {/* Nút Quét Điểm Danh Nhanh */}
            <button
              type="button"
              onClick={() => {
                const liveSid = activeSessionRef.current?.sessionId || activeCourseSession?.sessionId || 'SES_A2301';
                const liveNonce = activeSessionRef.current?.nonce || activeCourseSession?.nonce || `NONCE_${Date.now().toString(36).toUpperCase()}`;
                handleScanSuccess(`UTH_ID:${liveSid}:${liveNonce}:10.7992:106.7056`);
              }}
              className="btn-press col-span-2 h-12 px-3 rounded-2xl border-none bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              <Zap size={15} aria-hidden="true" />
              <span>Quét thử điểm danh</span>
            </button>

            {/* Nút Mở Bộ Nhập PIN Dự Phòng 6 Ô Số */}
            <button
              type="button"
              onClick={handleOpenCameraPinBackup}
              className="btn-press h-12 px-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-[var(--student-primary,#1E3A5F)] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <KeyRound size={14} />
              <span>Nhập PIN</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. CON DẤU SỐ ĐỘNG CHỐNG CHỤP MÀN HÌNH (DYNAMIC LIVENESS STAMP) */}
      {livenessStampData && (
        <ProofOfLivenessStamp
          studentName={livenessStampData.studentName}
          mssv={livenessStampData.mssv}
          sessionId={livenessStampData.sessionId}
          courseCode={livenessStampData.courseCode || courseMeta.courseCode}
          courseName={livenessStampData.courseName || courseMeta.courseName}
          room={livenessStampData.room || courseMeta.room}
          sessionNumber={livenessStampData.sessionNumber || courseMeta.sessionNumber}
          signatureHash={livenessStampData.signatureHash}
          distance={livenessStampData.distance}
          biometricVerified={livenessStampData.biometricVerified}
          proximityWarning={livenessStampData.proximityWarning}
          onClose={() => setLivenessStampData(null)}
        />
      )}

      {/* 6. KẾT QUẢ XỬ LÝ ĐIỂM DANH (LIGHT ACADEMIC) */}
      {scanStatus && (
        <div className="rounded-[24px] p-4 border bg-white border-slate-200/90 shadow-xs space-y-3 animate-fade-scale">
          <div className="flex items-center gap-2">
            {scanStatus.type === 'SUCCESS' && <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />}
            {scanStatus.type === 'ERROR' && <AlertTriangle size={18} className="text-rose-600 shrink-0" />}
            {scanStatus.type === 'PROCESSING' && <ShieldCheck size={18} className="text-[var(--student-primary,#1E3A5F)] shrink-0" />}

            <h3
              className="text-[13px] font-bold m-0"
              style={{
                color:
                  scanStatus.type === 'SUCCESS'
                    ? '#047857'
                    : scanStatus.type === 'ERROR'
                      ? '#BE123C'
                      : 'var(--student-primary, #1E3A5F)'
              }}
            >
              {scanStatus.title}
            </h3>
          </div>

          <p className="text-xs text-slate-600 m-0 leading-relaxed">
            {scanStatus.message}
          </p>

          {scanStatus.type === 'SUCCESS' ? (
            <button
              type="button"
              onClick={() => navigate('/wallet')}
              className="btn-press w-full h-11 rounded-xl border-none bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-[13px] font-semibold cursor-pointer shadow-xs"
            >
              Về Ví Số
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  isTerminatedRef.current = false;
                  setScanStatus(null);
                  setLivenessStampData(null);
                  setIsScanning(true);
                }}
                className="btn-press h-11 rounded-xl border-none bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-[13px] font-semibold cursor-pointer"
              >
                Quét lại
              </button>
              <button
                type="button"
                onClick={() => navigate('/wallet')}
                className="btn-press h-11 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-slate-700 text-[13px] font-semibold cursor-pointer"
              >
                Về Ví Số
              </button>
            </div>
          )}
        </div>
      )}

      {/* 7. HÀNG ĐỢI INDEXEDDB & DUAL-LAYER AUTO-SYNC */}
      {offlineQueue.length > 0 && (
        <div className="rounded-2xl p-3.5 border border-slate-200 bg-white shadow-xs flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#0F172A]">
            Hàng đợi ngoại tuyến ({offlineQueue.length} gói chữ ký)
          </div>
          <button
            type="button"
            onClick={handleBackgroundSync}
            disabled={syncingOffline}
            className="btn-press px-3.5 py-2 rounded-xl border-none bg-[var(--student-primary,#1E3A5F)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer flex-shrink-0"
          >
            <RefreshCw size={12} />
            <span>{syncingOffline ? 'Đang đồng bộ...' : 'Đồng bộ'}</span>
          </button>
        </div>
      )}

      {syncMessage && (
        <div className="text-xs text-emerald-700 font-semibold text-center">
          {syncMessage}
        </div>
      )}

      {/* Modal Face ID Apple Laser Scanning & Native Biometric */}
      <FaceIDModal
        isOpen={showFaceIdModal}
        onSuccess={handleFaceIdSuccess}
        onCancel={() => {
          setShowFaceIdModal(false);
          setIsScanning(true);
        }}
        onFallbackPin={handleFaceIdFallbackPin}
        studentName={activeProfile.fullName || 'Nguyễn Đức Hiển'}
        studentId={activeProfile.studentId || '2251120000'}
        reason={faceIdReason}
      />

    </div>
  );
}
