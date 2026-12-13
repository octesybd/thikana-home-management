import { useId } from 'react';
import { motion } from 'motion/react';

interface ThikanaLogoProps {
  size?: number;
  animate?: boolean;
  accentColor?: string;
}

export function ThikanaLogo({
  size = 44,
  animate = false,
  accentColor = '#10B981',
}: ThikanaLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgGrad = `thikanaBg-${uid}`;
  const rimGrad = `thikanaRim-${uid}`;
  const jadeGrad = `thikanaJade-${uid}`;
  const goldGrad = `thikanaGold-${uid}`;
  const glowGrad = `thikanaGlow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Thikana architectural crest"
    >
      <defs>
        <linearGradient id={bgGrad} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A2433" />
          <stop offset="55%" stopColor="#0E141D" />
          <stop offset="100%" stopColor="#070A0E" />
        </linearGradient>

        <linearGradient id={rimGrad} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(110, 231, 183, 0.55)" />
          <stop offset="50%" stopColor="rgba(255, 255, 255, 0.14)" />
          <stop offset="100%" stopColor="rgba(234, 179, 100, 0.45)" />
        </linearGradient>

        <linearGradient id={jadeGrad} x1="12" y1="14" x2="52" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="48%" stopColor={accentColor} />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>

        <linearGradient id={goldGrad} x1="22" y1="14" x2="44" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#EAB364" />
          <stop offset="100%" stopColor="#C27803" />
        </linearGradient>

        <radialGradient id={glowGrad} cx="50%" cy="38%" r="50%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Flagship Chamfered Obsidian Crest */}
      <rect
        x="3.5"
        y="3.5"
        width="57"
        height="57"
        rx="17"
        fill={`url(#${bgGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="1.5"
      />

      {/* Subtle Core Aura */}
      <circle cx="32" cy="30" r="21" fill={`url(#${glowGrad})`} />

      {/* Outer Architectural Chevron Crown & Twin Towers */}
      <motion.path
        d="M14 31L32 14.5L50 31"
        stroke={`url(#${jadeGrad})`}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={animate ? { pathLength: 0, opacity: 0 } : false}
        animate={animate ? { pathLength: 1, opacity: 1 } : undefined}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Solid Geometric Flanking Pillars */}
      <motion.path
        d="M18.5 32.5V46C18.5 47.66 19.84 49 21.5 49H25.5V35.5H18.5"
        fill="rgba(248, 250, 252, 0.92)"
        initial={animate ? { opacity: 0, y: 6 } : false}
        animate={animate ? { opacity: 0.94, y: 0 } : undefined}
        transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M45.5 32.5V46C45.5 47.66 44.16 49 42.5 49H38.5V35.5H45.5"
        fill="rgba(248, 250, 252, 0.92)"
        initial={animate ? { opacity: 0, y: 6 } : false}
        animate={animate ? { opacity: 0.94, y: 0 } : undefined}
        transition={{ duration: 0.45, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Sculptural Champagne-Gold "T" Keystone & Portal */}
      <motion.path
        d="M24.5 29.5H39.5V34H34.25V49H29.75V34H24.5V29.5Z"
        fill={`url(#${goldGrad})`}
        initial={animate ? { scale: 0.72, opacity: 0 } : false}
        animate={animate ? { scale: 1, opacity: 1 } : undefined}
        style={{ transformOrigin: '32px 39px' }}
        transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.4 }}
      />

      {/* Apex Diamond Beacon */}
      <motion.path
        d="M32 20L35.5 23.5L32 27L28.5 23.5L32 20Z"
        fill={`url(#${goldGrad})`}
        initial={animate ? { scale: 0, opacity: 0 } : false}
        animate={animate ? { scale: 1, opacity: 1 } : undefined}
        style={{ transformOrigin: '32px 23.5px' }}
        transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.58 }}
      />
    </svg>
  );
}

