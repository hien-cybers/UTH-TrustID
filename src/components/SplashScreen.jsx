// src/components/SplashScreen.jsx - Màn Hình Khởi Động Nhanh (Institutional Academic Light)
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
    }, 1050);

    const removeTimer = setTimeout(() => {
      if (onFinishRef.current) onFinishRef.current();
    }, 1450);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  return (
    <div
      className={`splash-container ${fading ? 'splash-hidden' : ''}`}
      style={{
        background: 'linear-gradient(135deg, #EAFBF6 0%, #F2F7FE 52%, #E3ECFA 100%)'
      }}
    >
      <div className="splash-ring" />
      <div className="splash-ring" />

      <div
        className="splash-logo-box"
        style={{
          background: 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)',
          boxShadow: '0 18px 40px -10px rgba(30, 58, 95, 0.38)'
        }}
      >
        <ShieldCheck size={46} color="#FFFFFF" strokeWidth={2.2} />
      </div>

      <div className="splash-text-group" style={{ textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '5px 12px',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.88)',
            border: '1px solid #E2E8F0',
            marginBottom: '10px'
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
            fontSize: '24px',
            fontWeight: 700,
            color: '#1E3A5F',
            letterSpacing: '-0.3px'
          }}
        >
          Ví Định Danh <span style={{ color: '#2563EB' }}>Sinh Viên</span>
        </div>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 600,
            color: '#64748B',
            letterSpacing: '0.8px',
            marginTop: '4px'
          }}
        >
          TRƯỜNG ĐH GIAO THÔNG VẬN TẢI TP.HCM
        </div>
      </div>

      <div className="splash-loader-bar">
        <div
          className="splash-loader-fill"
          style={{ background: 'linear-gradient(90deg, #1E3A5F, #2563EB, #0D9488)' }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
          fontSize: '10.5px',
          color: '#64748B',
          fontFamily: 'JetBrains Mono, monospace'
        }}
      >
        W3C DID • FIDO2 Passkey • Secure Enclave
      </div>
    </div>
  );
}
