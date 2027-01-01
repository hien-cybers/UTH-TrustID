// src/components/CameraScannerPro.jsx - Component Camera Quét Mã Chuẩn iOS Safari (Chống Chớp Tắt Triệt Để)
// Giải quyết 3 nguyên nhân cốt lõi trên Safari iOS:
// 1. Khóa chống gọi đè getUserMedia (isStartingRef + streamRef) & cách ly callback qua useRef (không re-run useEffect khi cha re-render).
// 2. Thẻ <video> bắt buộc có đủ autoPlay, playsInline, muted và chờ onloadedmetadata mới gọi .play().
// 3. Dọn dẹp triệt để MediaStreamTrack (track.stop()) khi đóng modal, chuyển tab hoặc quét thành công.
import React, { useEffect, useRef, useState, useCallback, memo } from 'react';
import { X, AlertCircle, RefreshCw, Camera } from 'lucide-react';
import jsQR from 'jsqr';
import { triggerScanSuccessFeedback } from '../utils/hapticAudioFeedback';

function parseQrPayload(decodedText) {
  if (typeof decodedText === 'string' && (decodedText.startsWith('UTH_ID:') || decodedText.startsWith('UTH:'))) {
    const parts = decodedText.split(':');
    const isUthId = parts[0] === 'UTH_ID';
    let serverUrl = '';
    if (isUthId && parts[7]) {
      try {
        serverUrl = decodeURIComponent(parts.slice(7).join(':'));
      } catch {}
    }
    return {
      type: 'ATTENDANCE_QR',
      prefix: parts[0],
      sessionId: parts[1],
      nonce: parts[2],
      sessionLat: parseFloat(parts[3]),
      sessionLon: parseFloat(parts[4]),
      timestamp: isUthId ? parseInt(parts[5], 10) : undefined,
      policy: (isUthId ? parts[6] : parts[5]) || 'HYBRID_4G_5G',
      serverUrl,
      raw: decodedText
    };
  }

  try {
    return JSON.parse(decodedText);
  } catch {
    return { challenge: decodedText, raw: decodedText };
  }
}

const CameraScannerPro = memo(function CameraScannerPro({ onClose, onScanSuccess }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);
  const isStartingRef = useRef(false); // Khóa chống gọi đè getUserMedia liên tục
  const hasScannedRef = useRef(false); // Đảm bảo chỉ bắn kết quả 1 lần duy nhất
  const onScanSuccessRef = useRef(onScanSuccess);
  const onCloseRef = useRef(onClose);

  const [errorMsg, setErrorMsg] = useState(null);

  // Giữ tham chiếu callback mới nhất mà KHÔNG kích hoạt lại useEffect của Camera
  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // 2. Hàm dọn dẹp luồng (Clean up stream) triệt để
  const stopCamera = useCallback(() => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.onloadedmetadata = null;
      videoRef.current.srcObject = null;
    }
    isStartingRef.current = false;
  }, []);

  // 1. Hàm khởi tạo Camera an toàn cho WebKit iOS
  const startCamera = useCallback(async () => {
    // Ngăn chặn khởi tạo lặp lại khi đang trong tiến trình bật camera
    if (isStartingRef.current || streamRef.current) return;
    isStartingRef.current = true;
    hasScannedRef.current = false;
    setErrorMsg(null);

    const constraints = {
      audio: false,
      video: {
        facingMode: { ideal: 'environment' }, // Ưu tiên camera sau trên iPhone / Android
        width: { ideal: 720 },
        height: { ideal: 720 },
        aspectRatio: { ideal: 1.0 }
      }
    };

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Trình duyệt không hỗ trợ truy cập Camera (Yêu cầu kết nối HTTPS).');
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      // Nếu component đã bị unmount trong lúc chờ cấp quyền thì đóng ngay stream
      if (!videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        isStartingRef.current = false;
        return;
      }

      streamRef.current = stream;
      const videoEl = videoRef.current;
      videoEl.setAttribute('playsinline', 'true');
      videoEl.setAttribute('webkit-playsinline', 'true');
      videoEl.muted = true;
      videoEl.srcObject = stream;

      // Bắt buộc trên Safari iOS: chờ nạp metadata rồi mới play()
      videoEl.onloadedmetadata = async () => {
        try {
          if (videoRef.current) {
            await videoRef.current.play();
          }
        } catch (playErr) {
          console.warn('Lỗi auto-play video:', playErr);
        }
      };

      // Chuẩn bị bộ giải mã QR trên luồng video (ưu tiên BarcodeDetector phần cứng + fallback jsQR Canvas)
      let barcodeDetector = null;
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          barcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
        } catch {}
      }

      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
      let isDecodingFrame = false;
      const QR_SCAN_CONFIG = {
        fps: 20, // Tăng tốc độ đọc lên 20 khung hình/giây (50ms/frame)
        qrbox: { width: 220, height: 220 }, // Gom vùng quét nhỏ gọn để chip lấy nét nhanh
        aspectRatio: 1.0
      };

      scanTimerRef.current = setInterval(async () => {
        const v = videoRef.current;
        if (!v || v.readyState < 2 || hasScannedRef.current || isDecodingFrame) return;
        isDecodingFrame = true;

        try {
          let rawQrText = null;

          // Cách 1: Giải mã bằng BarcodeDetector phần cứng (WebKit iOS 17+ / Chrome Android)
          if (barcodeDetector) {
            try {
              const barcodes = await barcodeDetector.detect(v);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                rawQrText = barcodes[0].rawValue;
              }
            } catch {}
          }

          // Cách 2: Giải mã bằng jsQR tốc độ 20 FPS ưu tiên vùng trung tâm qrbox 220x220
          if (!rawQrText && canvasRef.current) {
            try {
              const canvas = canvasRef.current;
              const w = v.videoWidth || 480;
              const h = v.videoHeight || 480;
              if (w > 0 && h > 0) {
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  // Bước 2A: Cắt vùng trung tâm qrbox (220x220) tỷ lệ 1:1 để giải mã siêu tốc (< 4ms)
                  const minDim = Math.min(w, h);
                  const cropSize = Math.floor(minDim * 0.68);
                  const sx = Math.floor((w - cropSize) / 2);
                  const sy = Math.floor((h - cropSize) / 2);
                  const boxW = QR_SCAN_CONFIG.qrbox.width;
                  const boxH = QR_SCAN_CONFIG.qrbox.height;

                  canvas.width = boxW;
                  canvas.height = boxH;
                  ctx.drawImage(v, sx, sy, cropSize, cropSize, 0, 0, boxW, boxH);
                  const boxData = ctx.getImageData(0, 0, boxW, boxH);
                  const boxCode = jsQR(boxData.data, boxData.width, boxData.height, {
                    inversionAttempts: 'attemptBoth'
                  });
                  if (boxCode && boxCode.data) {
                    rawQrText = boxCode.data;
                  }

                  // Bước 2B: Fallback quét toàn khung hình nếu người dùng để lệch góc qrbox
                  if (!rawQrText) {
                    const scale = Math.min(1, 360 / Math.max(w, h));
                    const cw = Math.floor(w * scale);
                    const ch = Math.floor(h * scale);
                    canvas.width = cw;
                    canvas.height = ch;
                    ctx.drawImage(v, 0, 0, cw, ch);
                    const fullData = ctx.getImageData(0, 0, cw, ch);
                    const fullCode = jsQR(fullData.data, fullData.width, fullData.height, {
                      inversionAttempts: 'dontInvert'
                    });
                    if (fullCode && fullCode.data) {
                      rawQrText = fullCode.data;
                    }
                  }
                }
              }
            } catch {}
          }

          if (rawQrText && !hasScannedRef.current) {
            hasScannedRef.current = true;
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([40, 60, 40]);
            }
            triggerScanSuccessFeedback();
            stopCamera();
            if (onScanSuccessRef.current) {
              onScanSuccessRef.current(parseQrPayload(rawQrText));
            }
          }
        } finally {
          isDecodingFrame = false;
        }
      }, Math.round(1000 / QR_SCAN_CONFIG.fps));
    } catch (err) {
      console.error('Lỗi truy cập camera:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMsg('Không thể bật camera. Hãy kiểm tra cấp quyền Camera cho Safari trong Cài đặt iPhone.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setErrorMsg('Camera đang bị ứng dụng khác chiếm giữ. Vui lòng đóng ứng dụng nền.');
      } else {
        setErrorMsg('Lỗi khởi động camera: ' + err.message);
      }
    } finally {
      isStartingRef.current = false;
    }
  }, [stopCamera]);

  // 3. Quản lý vòng đời (Lifecycle) - Chỉ chạy đúng 1 lần khi mở Modal
  useEffect(() => {
    startCamera();

    // Dọn dẹp ngay khi đóng modal hoặc đổi tab
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  return (
    <div
      className="rounded-[24px] bg-white border border-slate-200/90 p-4 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.08)] font-sans text-[#0F172A]"
      style={{
        position: 'relative',
        width: '100%',
        boxSizing: 'border-box'
      }}
    >
      {/* Canvas ẩn phục vụ giải mã khung hình jsQR */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-[14px] font-bold text-[#0F172A]">
          <Camera size={17} className="text-[var(--student-primary,#1E3A5F)]" />
          <span>Khung ngắm Camera QR</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              if (onCloseRef.current) onCloseRef.current();
            }}
            aria-label="Đóng camera"
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border-none cursor-pointer flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Khung chứa Camera */}
      <div
        className={`relative w-full aspect-square rounded-[20px] overflow-hidden border flex items-center justify-center ${
          errorMsg
            ? 'bg-[#F8FAFC] border-slate-200'
            : 'bg-slate-900 border-slate-200'
        }`}
      >
        {/* Thẻ Video tối ưu cho Safari iOS: BẮT BUỘC có autoPlay, playsInline, muted */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: errorMsg ? 'none' : 'block'
          }}
        />

        {/* Khung ngắm định vị qrbox 220x220 căn tâm tuyệt đối và vạch quét laser */}
        {!errorMsg && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none'
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '216px',
                height: '216px',
                border: '2px dashed rgba(255, 255, 255, 0.85)',
                borderRadius: '22px',
                boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.35)'
              }}
            >
              <div
                className="laser-bar"
                style={{
                  position: 'absolute',
                  left: '6%',
                  width: '88%',
                  height: '2.5px',
                  background: 'linear-gradient(90deg, transparent, #38BDF8, #2563EB, transparent)',
                  boxShadow: '0 0 12px rgba(37, 99, 235, 0.7)'
                }}
              />
            </div>
          </div>
        )}

        {/* Thông báo lỗi sáng rõ nét + Nút Thử bật lại Camera */}
        {errorMsg && (
          <div className="p-6 text-center space-y-3 max-w-[300px]">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mx-auto flex items-center justify-center">
              <AlertCircle size={24} />
            </div>
            <div className="text-[13px] font-semibold text-rose-700 leading-relaxed">
              {errorMsg}
            </div>
            <div className="text-[11.5px] text-slate-600 leading-relaxed">
              Mẹo iPhone: Bấm biểu tượng <b className="text-[#0F172A]">aA</b> trên thanh địa chỉ Safari &rarr;{' '}
              <b className="text-[#0F172A]">Cài đặt trang web</b> &rarr;{' '}
              <b className="text-[#0F172A]">Camera: Cho phép</b>.
            </div>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                startCamera();
              }}
              className="btn-press px-4 py-2.5 rounded-xl border border-[var(--student-primary-border,#BFDBFE)] bg-[var(--student-primary-soft,#EFF6FF)] text-[var(--student-primary,#1E3A5F)] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw size={14} />
              <span>Thử bật lại Camera</span>
            </button>
          </div>
        )}
      </div>

      {!errorMsg && (
        <div className="mt-2.5 text-center text-xs font-medium text-slate-500">
          Căn chỉnh mã QR vào giữa khung ngắm để tự động quét
        </div>
      )}
    </div>
  );
});

export default CameraScannerPro;

