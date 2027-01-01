import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, animate } from 'motion/react';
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
