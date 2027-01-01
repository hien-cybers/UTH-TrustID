import React, { useEffect, useState, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  animate
} from 'motion/react';
import {
  useMotionTokens,
  useShouldReduceMotion
} from '@animate-ui/react/utils/motion';

/**
 * Shared sliding indicator (Sidebar active pill, Tab underline, Navbar underline)
 * Follows Animate UI `recipes/indicator.md`: `spring.selection`, single shared `layoutId`.
 */
export function SlidingIndicator({ layoutId, className = '' }) {
  const { spring } = useMotionTokens();
  return (
    <motion.span
      layoutId={layoutId}
      transition={spring.selection}
      aria-hidden="true"
      className={className}
    />
  );
}

/**
 * Pressable interactive card following `recipes/card.md`:
 * Scales to `scale.choice` (0.985) on `spring.press` when tapped; never scales on hover.
 */
export function AnimatedCard({ onClick, className = '', children, ...rest }) {
  const reduce = useShouldReduceMotion();
  const { spring, scale } = useMotionTokens();
  const pressed = reduce ? 'scale(1)' : `scale(${scale.choice})`;

  return (
    <motion.div
      onClick={onClick}
      initial={{ transform: 'scale(1)' }}
      whileTap={onClick ? { transform: pressed } : undefined}
      transition={spring.press}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hand-built toast banner with real enter & exit (`recipes/toast.md`):
 * Enters on `spring.toast` out of `blur.surface` and `scale.toast`, exits on `transition.dismiss`.
 */
export function AnimatedToast({ visible, message, onClose }) {
  const reduce = useShouldReduceMotion();
  const { spring, transition, scale, blur } = useMotionTokens();

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key="portal-toast"
          role="status"
          initial={{
            opacity: 0,
            y: reduce ? 0 : -10,
            scale: reduce ? 1 : scale.toast,
            filter: blur.surface
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
            transition: spring.toast
          }}
          exit={{
            opacity: 0,
            scale: reduce ? 1 : scale.toast,
            filter: blur.surface,
            transition: transition.dismiss
          }}
          className="px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-[13px] font-medium flex items-center justify-between gap-3 shadow-2xs"
        >
          <span>{message}</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thông báo"
              className="text-blue-500 hover:text-blue-800 bg-transparent border-none cursor-pointer px-1.5 py-0.5 rounded-lg text-xs font-bold"
            >
              ✕
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Centered Modal following `recipes/modal.md`:
 * Tips forward from `perspective(500px) rotateX(-20deg) scale(0.8)` out of `blur.surface`
 * on `spring.dialog` + `transition.dialogFade`, and leaves immediately on `transition.dismiss`.
 */
export function AnimatedModal({ open, onClose, maxWidthClass = 'max-w-md', children }) {
  const reduce = useShouldReduceMotion();
  const { spring, transition, scale, blur } = useMotionTokens();

  const tipped = `perspective(500px) rotateX(-16deg) scale(${scale.dialog})`;
  const upright = 'perspective(500px) rotateX(0deg) scale(1)';

  const hidden = {
    opacity: 0,
    filter: blur.surface,
    transform: reduce ? upright : tipped
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && onClose) onClose();
          }}
          initial={{ backgroundColor: 'rgba(15, 23, 42, 0)' }}
          animate={{
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            transition: transition.overlay
          }}
          exit={{
            backgroundColor: 'rgba(15, 23, 42, 0)',
            transition: transition.dismiss
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            key="modal-panel"
            initial={hidden}
            animate={{
              opacity: 1,
              filter: 'blur(0px)',
              transform: upright,
              transition: { ...spring.dialog, opacity: transition.dialogFade }
            }}
            exit={{
              ...hidden,
              transition: transition.dismiss
            }}
            className={`w-full ${maxWidthClass}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Counting KPI Number following `recipes/page.md` and `spring.number` (`stiffness: 90, damping: 50`).
 * Respects reduced motion (displays final value immediately without ticking).
 */
export function AnimatedNumber({
  value,
  from = 0,
  decimals = 0,
  suffix = '',
  locale = 'vi-VN'
}) {
  const reduce = useShouldReduceMotion();
  const { spring } = useMotionTokens();
  const motionVal = useMotionValue(reduce ? value : from);
  const [displayVal, setDisplayVal] = useState(reduce ? value : from);

  useEffect(() => {
    if (reduce) return undefined;
    const controls = animate(motionVal, value, {
      ...spring.number,
      onUpdate: (latest) => setDisplayVal(latest)
    });
    return () => controls.stop();
  }, [value, reduce, motionVal, spring.number]);

  const shownVal = reduce ? value : displayVal;
  const formatted =
    decimals > 0
      ? shownVal.toFixed(decimals).replace('.', ',')
      : Math.round(shownVal).toLocaleString(locale);

  return (
    <span className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}


/**
 * Smooth screen/tab crossfade transition (`AnimatedPage`)
 * Uses GPU-composited opacity + tiny y offset with Animate UI spring tokens.
 */
export function AnimatedPage({ pageKey, className = '', children }) {
  const reduce = useShouldReduceMotion();
  const { spring, transition } = useMotionTokens();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pageKey}
        initial={{ opacity: 0, y: reduce ? 0 : 8 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: { ...spring.dialog, opacity: transition.dialogFade }
        }}
        exit={{
          opacity: 0,
          y: reduce ? 0 : -4,
          transition: transition.dismiss
        }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * GPU-accelerated 3D Perspective Tilt Card (`Tilt3DCard`)
 * Responds softly to cursor position with spring damping and specular light glare.
 * Zero continuous rAF loops when idle; respects `prefers-reduced-motion`.
 */
export function Tilt3DCard({
  onClick,
  maxTilt = 7,
  perspective = 950,
  glareColor = 'rgba(124, 58, 237, 0.12)',
  className = '',
  children
}) {
  const reduce = useShouldReduceMotion();
  const { spring, scale } = useMotionTokens();
  const cardRef = useRef(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const springCfg = { stiffness: 260, damping: 24, mass: 0.6 };
  const rotateX = useSpring(rawX, springCfg);
  const rotateY = useSpring(rawY, springCfg);
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 220, damping: 28 });

  const glareBg = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(circle at ${gx}% ${gy}%, ${glareColor} 0%, rgba(255,255,255,0) 68%)`
  );

  const handlePointerMove = (e) => {
    if (reduce || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawX.set((0.5 - py) * maxTilt * 2);
    rawY.set((px - 0.5) * maxTilt * 2);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
    glareOpacity.set(0);
  };

  const pressed = reduce ? 1 : scale.choice;

  return (
    <div style={{ perspective: `${perspective}px` }} className="h-full">
      <motion.div
        ref={cardRef}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          reduce
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d'
              }
        }
        whileTap={onClick ? { scale: pressed } : undefined}
        transition={spring.press}
        className={`relative overflow-hidden ${className}`}
      >
        {!reduce && (
          <motion.div
            aria-hidden="true"
            style={{
              background: glareBg,
              opacity: smoothGlareOpacity
            }}
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
          />
        )}
        <div className="relative z-20 h-full flex flex-col justify-between">{children}</div>
      </motion.div>
    </div>
  );
}

/**
 * Interactive 3D Holographic Trust Shield (`Interactive3DShield`)
 * Multi-depth parallax layers (`translateZ`) reacting smoothly to cursor movement.
 */
export function Interactive3DShield({ onClick }) {
  const reduce = useShouldReduceMotion();
  const stageRef = useRef(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springCfg = { stiffness: 180, damping: 22, mass: 0.7 };
  const rotateX = useSpring(rawX, springCfg);
  const rotateY = useSpring(rawY, springCfg);

  const handlePointerMove = (e) => {
    if (reduce || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(-py * 24);
    rawY.set(px * 26);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      title="Nhấn để đăng nhập hệ thống"
      style={{ perspective: '1050px' }}
      className="relative w-[290px] h-[290px] sm:w-[320px] sm:h-[320px] flex items-center justify-center select-none cursor-pointer group"
    >
      {/* Hào quang nền phía sau */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[265px] h-[265px] rounded-full transition-transform duration-300 group-hover:scale-105"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(237,233,254,0.8) 44%, rgba(124,58,237,0.18) 68%, transparent 82%)'
        }}
      />

      <motion.div
        style={
          reduce
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d'
              }
        }
        whileTap={reduce ? undefined : { scale: 0.97 }}
        className="relative w-full h-full flex items-center justify-center"
      >
        {/* Lớp 1 (Độ sâu -22px): Vòng quỹ đạo lớn ngoài cùng */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[268px] h-[268px] sm:w-[292px] sm:h-[292px] rounded-full"
          style={{
            transform: reduce ? undefined : 'translateZ(-22px)',
            animation: reduce ? 'none' : 'orbitSpinClockwise 34s linear infinite'
          }}
        >
          <svg className="w-full h-full" viewBox="0 0 400 400" fill="none">
            <circle
              cx="200"
              cy="200"
              r="186"
              stroke="url(#outerOrbit3D)"
              strokeWidth="2.4"
              strokeDasharray="16 10 4 10"
            />
            <circle cx="200" cy="14" r="5.5" fill="#6D28D9" />
            <circle cx="386" cy="200" r="5.5" fill="#0EA5E9" />
            <circle cx="200" cy="386" r="5" fill="#7C3AED" />
            <circle cx="14" cy="200" r="5.5" fill="#0EA5E9" />
            <defs>
              <linearGradient id="outerOrbit3D" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.35" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Lớp 2 (Độ sâu -6px): Vòng quỹ đạo xoay ngược chiều */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[206px] h-[206px] sm:w-[224px] sm:h-[224px] rounded-full"
          style={{
            transform: reduce ? undefined : 'translateZ(-6px)',
            animation: reduce ? 'none' : 'orbitSpinCounter 22s linear infinite'
          }}
        >
          <svg className="w-full h-full" viewBox="0 0 304 304" fill="none">
            <circle
              cx="152"
              cy="152"
              r="140"
              stroke="url(#innerOrbit3D)"
              strokeWidth="2.4"
              strokeDasharray="65 35 20 35"
              strokeLinecap="round"
            />
            <circle cx="152" cy="12" r="4.5" fill="#0EA5E9" />
            <circle cx="152" cy="292" r="4.5" fill="#7C3AED" />
            <defs>
              <linearGradient id="innerOrbit3D" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.25" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Lớp 3 (Độ sâu +26px): Khiên bảo mật 3D trung tâm & bệ đỡ */}
        <div
          className="relative flex flex-col items-center pt-2"
          style={{
            transform: reduce ? undefined : 'translateZ(26px)'
          }}
        >
          <div
            style={{
              animation: reduce ? 'none' : 'shieldFloatPulse 5.2s ease-in-out infinite'
            }}
            className="relative"
          >
            <svg
              className="w-34 h-38 sm:w-38 sm:h-42 overflow-visible drop-shadow-[0_18px_28px_rgba(91,33,182,0.28)]"
              viewBox="0 0 200 230"
              fill="none"
            >
              <defs>
                <linearGradient id="shieldOuter3D" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F5F3FF" />
                  <stop offset="35%" stopColor="#A855F7" />
                  <stop offset="75%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
                <linearGradient id="shieldInner3D" x1="15%" y1="10%" x2="85%" y2="95%">
                  <stop offset="0%" stopColor="#3B2396" stopOpacity="0.98" />
                  <stop offset="55%" stopColor="#1E1354" stopOpacity="0.99" />
                  <stop offset="100%" stopColor="#0F1B44" stopOpacity="0.99" />
                </linearGradient>
                <linearGradient id="neonRim3D" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="50%" stopColor="#E879F9" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <path
                d="M100 14 L176 46 V112 C176 165 142 202 100 220 C58 202 24 165 24 112 V46 L100 14 Z"
                fill="#4C1D95"
                opacity="0.34"
                transform="translate(7, 8)"
              />
              <path
                d="M100 14 L176 46 V112 C176 165 142 202 100 220 C58 202 24 165 24 112 V46 L100 14 Z"
                fill="url(#shieldInner3D)"
                stroke="url(#shieldOuter3D)"
                strokeWidth="5"
              />
              <path
                d="M100 27 L163 54 V110 C163 155 135 186 100 202 C65 186 37 155 37 110 V54 L100 27 Z"
                fill="none"
                stroke="url(#neonRim3D)"
                strokeWidth="2.5"
                opacity="0.95"
              />
              <circle cx="100" cy="94" r="21" fill="url(#shieldOuter3D)" opacity="0.96" />
              <path
                d="M62 156 C62 133 78 122 100 122 C122 122 138 133 138 156"
                fill="url(#shieldOuter3D)"
                opacity="0.92"
              />
              <g transform="translate(122, 134)">
                <path
                  d="M28 4 L52 14 V35 C52 51 41 63 28 69 C15 63 4 51 4 35 V14 L28 4 Z"
                  fill="#6D28D9"
                  stroke="#F3E8FF"
                  strokeWidth="3.2"
                />
                <path
                  d="M18 36 L25 43 L39 27"
                  stroke="#FFFFFF"
                  strokeWidth="4.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </div>

          <div className="relative -mt-1.5 flex flex-col items-center">
            <div className="w-40 h-8 rounded-full bg-gradient-to-b from-[#2E1E72] to-[#110B36] border-2 border-[#A78BFA] shadow-[0_12px_24px_rgba(91,33,182,0.34)] flex items-center justify-center">
              <div className="w-28 h-4 rounded-full border border-dashed border-[#38BDF8]/80" />
            </div>
          </div>
        </div>

        {/* Lớp 4 (Độ sâu +44px): Các nhãn nổi Hologram 3D tách lớp */}
        <div
          style={{ transform: reduce ? undefined : 'translateZ(44px)' }}
          className="pointer-events-none hidden sm:flex absolute top-5 -left-3 px-3 py-1.5 rounded-xl bg-white/95 border border-purple-200 shadow-[0_10px_24px_rgba(109,40,217,0.14)] items-center gap-1.5"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-[11.5px] font-bold text-[#1E1B4B]">W3C DID</span>
        </div>

        <div
          style={{ transform: reduce ? undefined : 'translateZ(48px)' }}
          className="pointer-events-none hidden sm:flex absolute top-10 -right-4 px-3 py-1.5 rounded-xl bg-white/95 border border-sky-200 shadow-[0_10px_24px_rgba(14,165,233,0.16)] items-center gap-1.5"
        >
          <span className="w-2 h-2 rounded-full bg-sky-500" />
          <span className="text-[11.5px] font-bold text-[#0F294E]">Passkey</span>
        </div>

        <div
          style={{ transform: reduce ? undefined : 'translateZ(42px)' }}
          className="pointer-events-none hidden sm:flex absolute bottom-6 -right-2 px-3 py-1.5 rounded-xl bg-white/95 border border-purple-200 shadow-[0_10px_24px_rgba(109,40,217,0.14)] items-center gap-1.5"
        >
          <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
          <span className="text-[11.5px] font-bold text-[#4C1D95]">Merkle Root</span>
        </div>
      </motion.div>
    </div>
  );
}
