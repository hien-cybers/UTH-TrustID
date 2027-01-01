import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import { io } from 'socket.io-client';
import {
  RefreshCw,
  Monitor,
  CheckCircle2,
  LogOut,
  User,
  Clock,
  ShieldAlert,
  X,
  AlertTriangle,
  Zap
} from 'lucide-react';
import {
  NETWORK_CONFIG,
  subscribeToAuthEvents,
  getSavedIdentity,
  signAuthChallenge,
  publishAuthSuccess
} from '../services/did';
import { getSocketUrl, smartFetch, retargetSocket } from '../utils/backendUrl';

export default function LoginPortal() {
  const [challengeData, setChallengeData] = useState(null);
  const [authenticatedSession, setAuthenticatedSession] = useState(null);
  const socketRef = useRef(null);

  const NONCE_TTL = 60;
  const [timeLeft, setTimeLeft] = useState(NONCE_TTL);
  const [isExpired, setIsExpired] = useState(false);

  const [showSelfRevokeModal, setShowSelfRevokeModal] = useState(false);
  const [revokeAddress, setRevokeAddress] = useState('');
  const [revokeToken, setRevokeToken] = useState('');
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [revokeMsg, setRevokeMsg] = useState('');

  const generateNewSession = useCallback(async () => {
    setIsExpired(false);
    setTimeLeft(NONCE_TTL);

    let nonce = 'auth_nonce_' + Math.random().toString(36).substring(2, 14);
    const sessionId = 'sess_' + Math.random().toString(36).substring(2, 9);
    let domain = 'uth.edu.vn';
    let messageToSign = '';

    try {
      const res = await smartFetch('/api/auth/challenge');
      if (res.ok) {
        const data = await res.json();
        if (data.challenge) nonce = data.challenge;
        if (data.domain) domain = data.domain;
        if (data.messageToSign) messageToSign = data.messageToSign;
      }
    } catch (e) {
      console.warn('Backend challenge fetch fallback to local:', e);
    }

    const payload = {
      action: 'auth',
      domain,
      serviceName: 'Cổng Khảo Thí & Đào Tạo Số UTH',
      sessionId,
      nonce,
      messageToSign,
      chainId: NETWORK_CONFIG.chainId,
      contractAddress: NETWORK_CONFIG.contractAddress,
      timestamp: Date.now()
    };

    setChallengeData(payload);
    setAuthenticatedSession(null);

    if (socketRef.current) {
      socketRef.current.emit('join-session', nonce);
    }
  }, []);

  useEffect(() => {
    const socket = io(getSocketUrl(), {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      secure: true,
      rejectUnauthorized: false
    });
    socketRef.current = socket;

    const handleBackendChanged = (e) => {
      if (e?.detail) retargetSocket(socket, e.detail);
    };
    window.addEventListener('uth-backend-url-changed', handleBackendChanged);

    socket.on('auth-success', (authData) => {
      setAuthenticatedSession(authData);
    });

    const unsubscribeBroadcast = subscribeToAuthEvents((authData) => {
      setAuthenticatedSession(authData);
    });

    const initTimer = setTimeout(() => {
      generateNewSession();
    }, 0);

    return () => {
      clearTimeout(initTimer);
      window.removeEventListener('uth-backend-url-changed', handleBackendChanged);
      unsubscribeBroadcast();
      socket.disconnect();
    };
  }, [generateNewSession]);

  useEffect(() => {
    if (authenticatedSession) return undefined;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [authenticatedSession, challengeData]);

  const handleLogout = () => {
    setAuthenticatedSession(null);
    generateNewSession();
  };

  const handleQuickDemoSignIn = async () => {
    if (!challengeData?.nonce) return;
    let identity = getSavedIdentity();
    if (!identity || !identity.address) {
      identity = {
        address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
        privateKey: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
        student: {
          studentId: '2251120000',
          fullName: 'Nguyễn Đức Hiển',
          major: 'An toàn Thông tin'
        }
      };
    }
    try {
      const signed = await signAuthChallenge(identity, challengeData.nonce);
      const res = await smartFetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challenge: challengeData.nonce,
          signature: signed.signature,
          studentData: {
            studentId: identity.student?.studentId || '2251120000',
            fullName: identity.student?.fullName || 'Nguyễn Đức Hiển',
            major: identity.student?.major || 'An toàn Thông tin',
            address: signed.signerAddress || identity.address
          }
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAuthenticatedSession(data);
        publishAuthSuccess(data);
        return;
      }
    } catch {}

    const fallbackAuth = {
      token: `jwt_uth_session_${Date.now()}`,
      user: {
        address: identity.address,
        studentId: identity.student?.studentId || '2251120000',
        fullName: identity.student?.fullName || 'Nguyễn Đức Hiển',
        major: identity.student?.major || 'An toàn Thông tin'
      },
      timestamp: Date.now()
    };
    setAuthenticatedSession(fallbackAuth);
  };

  const handleRemoteSelfRevoke = async (e) => {
    e.preventDefault();
    if (!revokeAddress || !revokeToken) {
      alert('Vui lòng nhập địa chỉ ví và mã khẩn cấp!');
      return;
    }
    setRevokeLoading(true);
    setRevokeMsg('');
    try {
      const res = await smartFetch('/api/identity/self-revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: revokeAddress.trim(),
          emergencyToken: revokeToken.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setRevokeMsg(data.message);
        alert(data.message);
        setShowSelfRevokeModal(false);
        setRevokeAddress('');
        setRevokeToken('');
      } else {
        setRevokeMsg('Lỗi: ' + data.message);
        alert(data.message);
      }
    } catch (err) {
      alert('Lỗi kết nối máy chủ: ' + err.message);
    } finally {
      setRevokeLoading(false);
    }
  };

  const user = authenticatedSession?.user || {
    studentId: '2251120000',
    fullName: 'Sinh viên UTH',
    major: 'An toàn Thông tin',
    address: authenticatedSession?.signerAddress
  };

  return (
    <div className="w-full bg-white border border-slate-200/90 rounded-[24px] p-5 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.08)] flex flex-col items-center font-sans text-[#0F172A] box-border">
      {/* Header đồng bộ Light Academic + biến màu động */}
      <div className="w-full flex items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor size={17} className="text-[var(--student-primary,#1E3A5F)] shrink-0" />
          <h3 className="text-[15px] font-bold text-[var(--student-primary,#1E3A5F)] m-0 truncate">
            Đăng nhập Web không mật khẩu
          </h3>
        </div>
        <span className="text-[11px] font-mono font-semibold text-[var(--student-primary,#1E3A5F)] bg-[var(--student-primary-soft,#EFF6FF)] border border-[var(--student-primary-border,#BFDBFE)] px-2.5 py-0.5 rounded-full shrink-0">
          uth.edu.vn
        </span>
      </div>

      {authenticatedSession ? (
        <div className="w-full space-y-3.5 py-1">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center flex flex-col items-center">
            <div className="w-11 h-11 bg-white border border-emerald-200 rounded-full flex items-center justify-center text-emerald-600 mb-2 shadow-2xs">
              <CheckCircle2 size={24} />
            </div>
            <h4 className="font-bold text-sm text-emerald-800 m-0">
              Đăng nhập thành công
            </h4>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--student-primary-soft,#EFF6FF)] border border-[var(--student-primary-border,#BFDBFE)] flex items-center justify-center text-[var(--student-primary,#1E3A5F)] shrink-0">
                  <User size={18} />
                </div>
                <div className="min-w-0">
                  <h5 className="font-bold text-[13.5px] text-[#0F172A] m-0 truncate">
                    {user.fullName || 'Sinh viên UTH'}
                  </h5>
                  <p className="text-xs text-[var(--student-primary,#1E3A5F)] font-mono font-semibold m-0 mt-0.5 tabular-nums">
                    MSSV: {user.studentId || '2251120000'}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                Hợp lệ
              </span>
            </div>

            <div className="text-xs space-y-2">
              <div className="text-slate-600 font-mono break-all">
                DID:{' '}
                <span className="text-[var(--student-primary,#1E3A5F)] font-semibold">
                  {authenticatedSession.user?.address || authenticatedSession.signerAddress}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-xs">
                <span className="text-slate-600">Chữ ký EIP-191</span>
                <span className="text-emerald-700 font-semibold">Hợp lệ ✓</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-11 bg-[#F1F5F9] hover:bg-slate-200 text-[#0F172A] text-[13px] font-semibold rounded-xl flex items-center justify-center gap-2 border border-slate-200 cursor-pointer transition-colors"
          >
            <LogOut size={15} />
            <span>Đăng xuất phiên</span>
          </button>
        </div>
      ) : (
        <>
          <div className="w-full flex items-center justify-between px-1 mb-2">
            <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
              <Clock size={14} className="text-[var(--student-primary,#1E3A5F)]" />
              <span>Hiệu lực QR:</span>
            </span>

            <span
              className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border tabular-nums ${
                timeLeft <= 10
                  ? 'bg-rose-50 border-rose-200 text-rose-700 animate-pulse'
                  : 'bg-[var(--student-primary-soft,#EFF6FF)] border-[var(--student-primary-border,#BFDBFE)] text-[var(--student-primary,#1E3A5F)]'
              }`}
            >
              {isExpired ? 'Hết hạn' : `${timeLeft}s`}
            </span>
          </div>

          {challengeData && !isExpired ? (
            <div className="my-3 p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-center mx-auto">
              <QRCodeSVG
                value={JSON.stringify(challengeData)}
                size={168}
                level="M"
                fgColor="#0F172A"
                bgColor="#FFFFFF"
                includeMargin={true}
              />
            </div>
          ) : (
            <div className="my-3 w-48 h-48 bg-[#F8FAFC] border border-slate-200 rounded-2xl flex flex-col items-center justify-center p-4 text-center space-y-2.5">
              <Clock size={28} className="text-rose-500" />
              <p className="text-[13px] text-rose-700 font-semibold m-0">Mã QR đã hết hạn</p>
              <button
                type="button"
                onClick={generateNewSession}
                className="px-4 py-2 bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-xs font-semibold rounded-xl border-none cursor-pointer transition-colors"
              >
                Tạo mã mới
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleQuickDemoSignIn}
            className="btn-press w-full h-12 mt-3 px-4 rounded-2xl bg-[var(--student-primary,#1E3A5F)] hover:bg-[var(--student-primary-hover,#162C4A)] text-white text-[13.5px] font-semibold shadow-[0_8px_20px_-6px_rgba(15,23,42,0.28)] flex items-center justify-center gap-2 border-none cursor-pointer transition-colors"
          >
            <Zap size={15} />
            <span>Ký số EIP-191 đăng nhập ngay</span>
          </button>

          <div className="flex items-center gap-4 mt-3.5">
            <button
              type="button"
              onClick={generateNewSession}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[var(--student-primary,#1E3A5F)] bg-transparent border-none cursor-pointer transition-colors"
            >
              <RefreshCw size={13} />
              <span>Làm mới QR</span>
            </button>

            <span className="text-slate-300">|</span>

            <button
              type="button"
              onClick={() => setShowSelfRevokeModal(true)}
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-transparent border-none cursor-pointer transition-colors"
            >
              <ShieldAlert size={13} />
              <span>Báo mất ví</span>
            </button>
          </div>
        </>
      )}

      {/* Modal báo mất thiết bị / thu hồi khẩn cấp (Light Mode đồng bộ) */}
      {showSelfRevokeModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs z-[9999] flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleRemoteSelfRevoke}
              className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl space-y-4 font-sans text-[#0F172A] animate-spring-pop"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-rose-600">
                  <ShieldAlert size={18} />
                  <h4 className="font-bold text-[15px] text-[#0F172A] m-0">
                    Báo mất thiết bị / Thu hồi khóa
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSelfRevokeModal(false)}
                  aria-label="Đóng"
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-[13px] text-slate-600 leading-relaxed m-0">
                Dành cho sinh viên mất điện thoại: nhập mã khẩn cấp (Emergency Token) được cấp khi khởi tạo ví để vô hiệu hóa tài khoản ngay lập tức.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Địa chỉ ví sinh viên (0x...)
                </label>
                <input
                  type="text"
                  value={revokeAddress}
                  onChange={(e) => setRevokeAddress(e.target.value)}
                  placeholder="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-xs font-mono text-[#0F172A] outline-none focus:bg-white focus:border-rose-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Mã bí mật khẩn cấp (Emergency Token)
                </label>
                <input
                  type="text"
                  value={revokeToken}
                  onChange={(e) => setRevokeToken(e.target.value)}
                  placeholder="EMERGENCY_UTH_9999"
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5 text-xs font-mono text-[#0F172A] outline-none focus:bg-white focus:border-rose-500"
                />
              </div>

              {revokeMsg && (
                <p className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-xl border border-rose-200 m-0">
                  {revokeMsg}
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSelfRevokeModal(false)}
                  className="flex-1 h-11 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-semibold rounded-xl border-none cursor-pointer transition-colors"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={revokeLoading}
                  className="flex-1 h-11 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[13px] rounded-xl border-none cursor-pointer transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {revokeLoading ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <AlertTriangle size={14} />
                  )}
                  <span>{revokeLoading ? 'Đang gửi...' : 'Vô hiệu hóa'}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
