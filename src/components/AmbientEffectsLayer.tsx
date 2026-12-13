import React from 'react';
import { EffectStyle } from '../types/study';

interface AmbientEffectsLayerProps {
  effectStyle: EffectStyle;
  ecoMode: boolean;
}

const PETAL_SEEDS = [
  { left: '8%', delay: '0s', duration: '15s', size: 10 },
  { left: '21%', delay: '3s', duration: '18s', size: 8 },
  { left: '36%', delay: '6s', duration: '14s', size: 11 },
  { left: '52%', delay: '1.5s', duration: '17s', size: 9 },
  { left: '68%', delay: '4.5s', duration: '16s', size: 10 },
  { left: '82%', delay: '2s', duration: '19s', size: 8 },
  { left: '91%', delay: '7s', duration: '15s', size: 9 },
];

export const AmbientEffectsLayer: React.FC<AmbientEffectsLayerProps> = ({
  effectStyle,
  ecoMode,
}) => {
  if (effectStyle === 'minimal' || ecoMode) {
    return null;
  }

  if (effectStyle === 'paper-grain') {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 paper-grain-surface opacity-70"
      />
    );
  }

  if (effectStyle === 'floating-petals') {
    return (
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-28 -right-28 w-[420px] h-[420px] rounded-full opacity-20 animate-float-slow"
          style={{
            background: 'radial-gradient(circle, var(--accent-color) 0%, transparent 70%)',
          }}
        />
        {PETAL_SEEDS.map((p, idx) => (
          <span
            key={idx}
            className="absolute -top-6 rounded-full animate-petal-drift"
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size * 0.7}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              backgroundColor: 'var(--accent-color)',
              opacity: 0.24,
            }}
          />
        ))}
      </div>
    );
  }

  // Default: 'gentle-aura' (lightweight radial gradients — zero filter blur battery drain)
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div
        className="absolute -top-36 right-[10%] w-[480px] h-[480px] rounded-full opacity-[0.12] dark:opacity-[0.16] animate-float-slow"
        style={{
          background: 'radial-gradient(circle, var(--accent-color) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-40 left-[15%] w-[420px] h-[420px] rounded-full opacity-[0.1] dark:opacity-[0.14] animate-float-slow"
        style={{
          background: 'radial-gradient(circle, #C88D44 0%, transparent 70%)',
          animationDelay: '4s',
        }}
      />
    </div>
  );
};
