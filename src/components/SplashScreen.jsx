// src/components/SplashScreen.jsx - Màn hình khởi động tinh gọn, đồng tâm & đồng bộ màu động
import React, { useEffect, useState, useRef } from 'react';
import '../styles/splashScreen.css';
import { ShieldCheck } from 'lucide-react';

export default function SplashScreen({ onFinish }) {
  const [fading, setFading] = useState(false);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 1200);

    const removeTimer = setTimeout(() => {
      if (onFinishRef.current) onFinishRef.current();
    }, 1600);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  return (
    <div className={`splash-container ${fading ? 'splash-hidden' : ''}`} role="status" aria-live="polite">
      {/* Biểu tượng + vòng sóng đồng tâm tuyệt đối */}
      <div className="splash-emblem-stage">
        <span className="splash-ring" aria-hidden="true" />
        <span className="splash-ring splash-ring-delay" aria-hidden="true" />
        <div className="splash-logo-box">
          <ShieldCheck size={40} color="#FFFFFF" strokeWidth={2.1} />
        </div>
      </div>

      {/* Thương hiệu & tên ứng dụng */}
      <div className="splash-text-group">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '5px 14px',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.92)',
            border: '1px solid #E2E8F0',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
            marginBottom: '14px'
          }}
        >
          <img
            src="/uth-logo.png"
            alt="UTH"
            style={{ height: '18px', width: 'auto', display: 'block', objectFit: 'contain' }}
          />
        </div>

        <div
          className="font-academic"
          style={{
            fontSize: '26px',
            fontWeight: 700,
            color: 'var(--student-primary, #1E3A5F)',
            lineHeight: 1.2
          }}
        >
          Ví Định Danh Sinh Viên
        </div>
        <div
          style={{
            fontSize: '12.5px',
            fontWeight: 500,
            color: '#475569',
            marginTop: '6px'
          }}
        >
          Trường ĐH Giao thông Vận tải TP.HCM
        </div>
      </div>

      {/* Thanh tiến trình đồng bộ 1.1s */}
      <div className="splash-loader-bar" aria-hidden="true">
        <div className="splash-loader-fill" />
      </div>

      <div className="splash-footer-note">
        W3C DID • FIDO2 Passkey • Secure Enclave
      </div>
    </div>
  );
}
