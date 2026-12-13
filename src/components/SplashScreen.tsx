import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ThikanaLogo } from './ThikanaLogo';

interface SplashScreenProps {
  onFinish: () => void;
  accentColor: string;
}

export function SplashScreen({ onFinish, accentColor }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 2150;
    const tick = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / duration) * 100));
      setProgress(pct);
      if (pct >= 100) window.clearInterval(tick);
    }, 30);

    const timer = window.setTimeout(onFinish, 2400);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
    };
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05, filter: 'blur(10px)' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-12 bg-[#080B0F] text-[#F8FAFC] overflow-hidden"
    >
      {/* Ambient Obsidian Aurora Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(16, 185, 129, 0.16) 0%, rgba(234, 179, 100, 0.06) 35%, rgba(8, 11, 15, 1) 72%)',
        }}
      />

      <div className="relative z-10 w-full flex justify-end max-w-md">
        <button
          type="button"
          onClick={onFinish}
          className="text-xs font-semibold text-[#94A3B8] hover:text-white px-3 py-2 rounded-xl transition-colors whitespace-nowrap"
        >
          Skip
        </button>
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center mb-7">
          <motion.div
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: [0.9, 1.25, 1.38], opacity: [0.45, 0.16, 0] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
            className="absolute h-32 w-32 rounded-[36px] border border-[#10B981]/40"
          />
          <motion.div
            initial={{ scale: 0.75, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 210, damping: 18 }}
            className="relative p-4 rounded-[30px] bg-[#11161E]/90 border border-white/10 shadow-[0_24px_64px_-12px_rgba(16,185,129,0.35)]"
          >
            <ThikanaLogo size={84} animate accentColor={accentColor} />
          </motion.div>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-4xl sm:text-5xl font-extrabold font-display tracking-tight"
        >
          Thikana
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.45 }}
          className="mt-2 text-base font-bangla text-[#94A3B8]"
        >
          ঠিকানা · স্মার্ট আবাসন ও নিরাপত্তা
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85, duration: 0.45 }}
        className="relative z-10 flex flex-col items-center gap-3 w-full max-w-[220px]"
      >
        <div className="w-full flex items-center justify-between text-[11px] font-mono-tabular text-[#94A3B8]">
          <span>Initializing Android Suite</span>
          <span className="font-bold text-[#10B981]">{progress}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full overflow-hidden bg-[#1A212D]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#EAB364]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs font-medium tracking-wide text-[#94A3B8] pt-1">
          Powered by <span className="font-bold text-[#EAB364]">Octesy</span>
        </p>
      </motion.div>
    </motion.div>
  );
}
