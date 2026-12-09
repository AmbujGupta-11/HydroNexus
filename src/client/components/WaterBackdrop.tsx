import React from 'react';

export const WaterBackdrop: React.FC<{ variant?: 'hero' | 'subtle' }> = ({
  variant = 'hero',
}) => {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle concentric ripple rings */}
      <div className="absolute -top-24 right-[10%] h-96 w-96 rounded-full border border-sky-300/30 animate-ripple" />
      <div
        className="absolute -top-12 right-[14%] h-72 w-72 rounded-full border border-cyan-400/25 animate-ripple"
        style={{ animationDelay: '1.6s' }}
      />

      {variant === 'hero' && (
        <svg
          className="absolute bottom-0 left-0 w-[112%] -ml-[6%] h-28 md:h-36 text-[#F6FAFD] animate-wave"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
        >
          <path
            fill="currentColor"
            fillOpacity="0.45"
            d="M0,96 C240,150 480,40 720,96 C960,152 1200,48 1440,92 L1440,160 L0,160 Z"
          />
        </svg>
      )}

      <svg
        className="absolute bottom-0 left-0 w-[112%] -ml-[6%] h-20 md:h-28 text-[#F6FAFD] animate-wave-slow"
        viewBox="0 0 1440 140"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,72 C280,128 520,24 820,78 C1080,124 1280,44 1440,74 L1440,140 L0,140 Z"
        />
      </svg>
    </div>
  );
};
