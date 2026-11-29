// ConfettiCelebration — Full-screen confetti celebration system (UI overlay)
// A lógica dos padrões de confetti vive em @/lib/celebrations (react-refresh)
import { useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { firePattern, type CelebrationType } from "@/lib/celebrations";

interface ConfettiCelebrationProps {
  show: boolean;
  type?: CelebrationType;
  /** Duration in ms before auto-cleanup (default 3000) */
  durationMs?: number;
  /** Called when the celebration is done */
  onDone?: () => void;
}

// ─── Component ───
export function ConfettiCelebration({
  show,
  type = "lesson-complete",
  durationMs = 3000,
  onDone,
}: ConfettiCelebrationProps) {
  const firedRef = useRef(false);

  const fire = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    firePattern(type);
  }, [type]);

  useEffect(() => {
    if (!show) {
      firedRef.current = false;
      return;
    }
    fire();
    const timer = setTimeout(() => onDone?.(), durationMs);
    return () => clearTimeout(timer);
  }, [show, fire, durationMs, onDone]);

  return null; // canvas-confetti renders to its own canvas, no DOM needed
}

// ─── Floating XP/Coins particles overlay ───
interface FloatingRewardProps {
  show: boolean;
  xp?: number;
  coins?: number;
  onDone?: () => void;
}

export function FloatingReward({ show, xp = 0, coins = 0, onDone }: FloatingRewardProps) {
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => onDone?.(), 2500);
    return () => clearTimeout(timer);
  }, [show, onDone]);

  return (
    <AnimatePresence>
      {show && (
        <div className="pointer-events-none fixed inset-0 z-[75] flex items-center justify-center">
          {/* XP floating up */}
          {xp > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.5 }}
              animate={{ opacity: 1, y: -60, scale: 1.2 }}
              exit={{ opacity: 0, y: -100 }}
              transition={{ duration: 1.8, ease: "easeOut" }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 font-display text-4xl font-bold text-xp drop-shadow-lg"
            >
              +{xp} XP ✨
            </motion.div>
          )}

          {/* Coins floating up (delayed) */}
          {coins > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.5 }}
              animate={{ opacity: 1, y: -30, scale: 1.1 }}
              exit={{ opacity: 0, y: -80 }}
              transition={{ duration: 1.8, delay: 0.3, ease: "easeOut" }}
              className="absolute left-1/2 top-[58%] -translate-x-1/2 font-display text-2xl font-bold text-coins drop-shadow-lg"
            >
              +{coins} 🪙
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
