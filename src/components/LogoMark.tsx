import React, { useState } from 'react';

interface LogoMarkProps {
  className?: string;
  accentColor?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({ className = 'w-9 h-9', accentColor }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="16"
          fill="var(--surface-card)"
          stroke="var(--surface-border)"
          strokeWidth="2.5"
        />
        <circle cx="32" cy="21" r="5" fill="#C88D44" />
        <path
          d="M16 30C16 28 18 26.8 20 27.3L31 30V47L18.5 43.8C17 43.4 16 42.1 16 40.6V30Z"
          stroke={accentColor || 'var(--accent-color)'}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M48 30C48 28 46 26.8 44 27.3L33 30V47L45.5 43.8C47 43.4 48 42.1 48 40.6V30Z"
          stroke={accentColor || 'var(--accent-color)'}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-xl border border-black/10 dark:border-white/15 bg-[#16181A] shrink-0 ${className}`}
    >
      <img
        src="/assets/aistudio/image_6a2b3fd0.png"
        alt="Logo LumenStudy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover scale-[1.36] select-none"
      />
    </span>
  );
};
