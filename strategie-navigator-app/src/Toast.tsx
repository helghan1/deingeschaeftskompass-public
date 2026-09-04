import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { AlertCircle, X, CheckCircle2, Info, AlertTriangle, Lightbulb } from "lucide-react";

export type ToastType = "info" | "warning" | "error" | "success" | "expert" | "tip";

interface ToastProps {
  isVisible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  type?: ToastType;
  duration?: number;
  onUndo?: () => void;
}

export const Toast: React.FC<ToastProps> = ({
  isVisible,
  onClose,
  title,
  description,
  type = "info",
  duration = 5000,
  onUndo,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [remainingTime, setRemainingTime] = useState(duration);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controls = useAnimation();

  // Status zurücksetzen, wenn der Toast eingeblendet wird
  useEffect(() => {
    if (isVisible) {
      setRemainingTime(duration);
      setIsHovered(false);
      controls.set({ width: "100%" });
    }
  }, [isVisible, duration, controls]);

  // Timer und Progress-Bar Logik
  useEffect(() => {
    if (isVisible && duration > 0 && !isHovered) {
      startTimeRef.current = Date.now();
      timerRef.current = setTimeout(onClose, remainingTime);

      controls.start({
        width: "0%",
        transition: { duration: remainingTime / 1000, ease: "linear" },
      });
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      controls.stop();
    };
  }, [isVisible, isHovered, remainingTime, onClose, controls, duration]);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (startTimeRef.current) {
      const timePassed = Date.now() - startTimeRef.current;
      setRemainingTime((prev) => Math.max(0, prev - timePassed));
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const variants = {
    info: {
      icon: Info,
      border: "border-blue-500/30",
      bg: "bg-blue-500/20",
      text: "text-blue-400",
      bar: "bg-blue-500",
    },
    warning: {
      icon: AlertTriangle,
      border: "border-amber-500/30",
      bg: "bg-amber-500/20",
      text: "text-amber-400",
      bar: "bg-amber-500",
    },
    error: {
      icon: AlertCircle,
      border: "border-rose-500/30",
      bg: "bg-rose-500/20",
      text: "text-rose-400",
      bar: "bg-rose-500",
    },
    success: {
      icon: CheckCircle2,
      border: "border-emerald-500/30",
      bg: "bg-emerald-500/20",
      text: "text-emerald-400",
      bar: "bg-emerald-500",
    },
    expert: {
      icon: AlertCircle,
      border: "border-purple-500/30",
      bg: "bg-purple-500/20",
      text: "text-purple-400",
      bar: "bg-purple-500",
    },
    tip: {
      icon: Lightbulb,
      border: "border-yellow-500/30",
      bg: "bg-yellow-500/20",
      text: "text-yellow-400",
      bar: "bg-yellow-500",
    },
  };

  const currentVariant = variants[type];
  const Icon = currentVariant.icon;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 50, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 20, x: "-50%" }}
          className="fixed bottom-8 left-1/2 z-[100] w-full max-w-md px-4 pointer-events-none"
        >
          <div
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`relative overflow-hidden bg-[#222222]/90 border ${currentVariant.border} rounded-2xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center gap-4 backdrop-blur-xl pointer-events-auto`}
          >
            <motion.div
              animate={isHovered ? { scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={isHovered ? { repeat: Infinity, duration: 1.5, ease: "easeInOut" } : { duration: 0.3 }}
              className={`p-2 ${currentVariant.bg} rounded-xl ${currentVariant.text}`}
            >
              <Icon size={20} />
            </motion.div>
            <div className="flex-1">
              <p className="text-sm font-black text-white uppercase tracking-tight">{title}</p>
              {description && <p className="text-xs text-slate-400">{description}</p>}
              {onUndo && (
                <div className="relative mt-3">
                  <button
                    onClick={() => {
                      onUndo();
                      onClose();
                    }}
                    className="group relative px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg overflow-hidden transition-all border border-white/5 hover:border-[#008cba]/30 active:scale-95"
                  >
                    {/* Inner Progress Layer */}
                    <motion.div animate={controls} className="absolute inset-0 bg-[#008cba]/20 pointer-events-none" />
                    <span className="relative z-10 text-[9px] font-black uppercase tracking-[0.2em] text-[#008cba] group-hover:text-white transition-colors">
                      Rückgängig
                    </span>
                  </button>
                </div>
              )}
            </div>
            <button onClick={onClose} className="p-1 hover:bg-white/5 rounded-lg text-slate-500 transition-colors">
              <X size={16} />
            </button>

            {/* Progress Bar */}
            {duration > 0 && (
              <motion.div
                animate={controls}
                className={`absolute bottom-0 left-0 h-0.5 ${currentVariant.bar} opacity-50`}
              />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
