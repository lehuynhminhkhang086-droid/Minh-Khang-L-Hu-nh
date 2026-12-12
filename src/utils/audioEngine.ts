import { BellStyle } from '../types/study';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playSoftTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  // Warm low-pass filter so chimes are never piercing or harsh
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), now + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

export function playGentleBell(style: BellStyle, volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.6, Math.max(0.05, volume * 0.35));

  if (style === 'wooden-marimba') {
    playSoftTone(ctx, 392.0, 0, 0.35, v, 'triangle');
    playSoftTone(ctx, 523.25, 0.14, 0.45, v * 0.85, 'triangle');
    playSoftTone(ctx, 659.25, 0.28, 0.65, v * 0.75, 'sine');
    return;
  }

  if (style === 'singing-bowl') {
    playSoftTone(ctx, 293.66, 0, 2.2, v * 0.85, 'sine');
    playSoftTone(ctx, 587.33, 0.04, 1.8, v * 0.25, 'sine');
    return;
  }

  if (style === 'raindrop') {
    playSoftTone(ctx, 659.25, 0, 0.38, v * 0.7, 'sine');
    playSoftTone(ctx, 783.99, 0.16, 0.45, v * 0.65, 'sine');
    playSoftTone(ctx, 523.25, 0.34, 0.7, v * 0.6, 'sine');
    return;
  }

  // Default: soft-chime (warm bell harmonics, never harsh)
  playSoftTone(ctx, 523.25, 0, 1.1, v * 0.8, 'sine');
  playSoftTone(ctx, 659.25, 0.18, 1.25, v * 0.7, 'sine');
  playSoftTone(ctx, 783.99, 0.36, 1.5, v * 0.65, 'sine');
}

export function playSoftClick(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.18, Math.max(0.02, volume * 0.14));
  playSoftTone(ctx, 440, 0, 0.09, v, 'sine');
}

export function playRewardMelody(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.45, Math.max(0.05, volume * 0.28));
  // Soft C major pentatonic ascending arpeggio
  const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playSoftTone(ctx, freq, idx * 0.09, 0.75, v * (0.9 - idx * 0.08), 'sine');
  });
}

export function playFarewellMelody(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.42, Math.max(0.05, volume * 0.28));
  // Gentle osu!-inspired warm descending farewell chord
  const notes = [659.25, 587.33, 493.88, 392.0];
  notes.forEach((freq, idx) => {
    playSoftTone(ctx, freq, idx * 0.14, 1.1, v * 0.85, 'sine');
  });
}
