import { AmbientSoundStyle, BellStyle } from '../types/study';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
  type: OscillatorType = 'sine',
  cutoff = 1800
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  // Warm low-pass filter so chimes are never piercing or harsh
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);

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
    playSoftTone(ctx, 293.66, 0, 2.2, v * 0.85, 'sine', 1200);
    playSoftTone(ctx, 587.33, 0.04, 1.8, v * 0.25, 'sine', 1200);
    return;
  }

  if (style === 'raindrop') {
    playSoftTone(ctx, 659.25, 0, 0.38, v * 0.7, 'sine');
    playSoftTone(ctx, 783.99, 0.16, 0.45, v * 0.65, 'sine');
    playSoftTone(ctx, 523.25, 0.34, 0.7, v * 0.6, 'sine');
    return;
  }

  if (style === 'wind-chime') {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0];
    pentatonic.forEach((f, idx) => {
      playSoftTone(ctx, f, idx * 0.11, 0.9, v * 0.55, 'sine', 1500);
    });
    return;
  }

  if (style === 'celesta') {
    playSoftTone(ctx, 440.0, 0, 0.85, v * 0.65, 'triangle', 1400);
    playSoftTone(ctx, 554.37, 0.15, 0.95, v * 0.6, 'sine', 1400);
    playSoftTone(ctx, 659.25, 0.3, 1.35, v * 0.6, 'sine', 1400);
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
  playSoftTone(ctx, 440, 0, 0.085, v, 'sine', 1200);
}

export function playTabTap(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.16, Math.max(0.02, volume * 0.12));
  playSoftTone(ctx, 329.63, 0, 0.07, v, 'triangle', 900);
  playSoftTone(ctx, 392.0, 0.03, 0.09, v * 0.7, 'sine', 1100);
}

export function playHalfProgressChime(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.28, Math.max(0.03, volume * 0.2));
  playSoftTone(ctx, 440.0, 0, 0.25, v, 'sine', 1400);
  playSoftTone(ctx, 554.37, 0.1, 0.4, v * 0.85, 'sine', 1500);
}

export function playFlipCardSound(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.15, Math.max(0.02, volume * 0.12));
  playSoftTone(ctx, 587.33, 0, 0.11, v, 'sine', 1300);
}

export function playSuccessChime(volume = 0.45, enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(0.32, Math.max(0.04, volume * 0.22));
  playSoftTone(ctx, 523.25, 0, 0.4, v, 'sine', 1400);
  playSoftTone(ctx, 659.25, 0.1, 0.55, v * 0.9, 'sine', 1500);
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

// Continuous Ambient Focus Soundscape Controller
let ambientCleanup: (() => void) | null = null;
let ambientMasterGain: GainNode | null = null;
let ambientAudioEl: HTMLAudioElement | null = null;

export const PAPER_WALLS_TRACK_URL = '/assets/aistudio/Paper_Walls_at_Daybreak_0da66ee0.mp3';

export function stopAmbientSound() {
  if (ambientCleanup) {
    ambientCleanup();
    ambientCleanup = null;
  }
  if (ambientAudioEl) {
    try {
      ambientAudioEl.pause();
      ambientAudioEl.currentTime = 0;
    } catch {
      // Ignore
    }
    ambientAudioEl = null;
  }
  ambientMasterGain = null;
}

export function updateAmbientVolume(volume: number) {
  if (ambientAudioEl) {
    ambientAudioEl.volume = Math.min(1, Math.max(0.02, volume));
  }
  if (ambientMasterGain && sharedCtx) {
    const safeVol = Math.min(0.45, Math.max(0.01, volume * 0.22));
    ambientMasterGain.gain.setTargetAtTime(safeVol, sharedCtx.currentTime, 0.15);
  }
}

export function startAmbientSound(
  style: AmbientSoundStyle,
  volume = 0.45,
  enabled = true,
  loop = true
) {
  stopAmbientSound();
  if (!enabled || style === 'none' || typeof window === 'undefined') return;

  if (style === 'paper-walls') {
    const audio = new Audio(PAPER_WALLS_TRACK_URL);
    audio.loop = loop;
    audio.preload = 'auto';
    audio.volume = Math.min(1, Math.max(0.02, volume));
    ambientAudioEl = audio;

    let detachUnlock: (() => void) | null = null;

    audio.play().catch(() => {
      // Autoplay blocked before first user gesture: unlock immediately on first click/keypress
      const resumeOnGesture = () => {
        if (ambientAudioEl === audio) {
          audio.play().catch(() => {});
        }
        window.removeEventListener('pointerdown', resumeOnGesture, true);
        window.removeEventListener('keydown', resumeOnGesture, true);
      };
      window.addEventListener('pointerdown', resumeOnGesture, true);
      window.addEventListener('keydown', resumeOnGesture, true);
      detachUnlock = () => {
        window.removeEventListener('pointerdown', resumeOnGesture, true);
        window.removeEventListener('keydown', resumeOnGesture, true);
      };
    });

    ambientCleanup = () => {
      if (detachUnlock) detachUnlock();
    };
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const master = ctx.createGain();
  const safeVol = Math.min(0.45, Math.max(0.01, volume * 0.22));
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(safeVol, ctx.currentTime + 0.6);
  master.connect(ctx.destination);
  ambientMasterGain = master;

  const nodesToStop: Array<{ stop: () => void; disconnect: () => void }> = [];
  const otherNodes: AudioNode[] = [master];
  let intervalId: number | null = null;

  if (style === 'soft-rain' || style === 'forest-breeze') {
    // Generate smooth 3-second looping brown/pink noise buffer
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = style === 'soft-rain' ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(style === 'soft-rain' ? 620 : 380, ctx.currentTime);
    if (style === 'forest-breeze') {
      filter.Q.setValueAtTime(0.9, ctx.currentTime);
    }

    // Gentle LFO breathing modulation
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(style === 'soft-rain' ? 0.14 : 0.11, ctx.currentTime);
    lfoGain.gain.setValueAtTime(style === 'soft-rain' ? 140 : 120, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(master);

    src.start();
    lfo.start();
    nodesToStop.push(src, lfo);
    otherNodes.push(filter, lfoGain);
  } else if (style === 'warm-lofi') {
    // Warm Fmaj7 soft pad harmonics
    const freqs = [174.61, 220.0, 261.63, 329.63];
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(520, ctx.currentTime);
    padFilter.connect(master);
    otherNodes.push(padFilter);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      g.gain.setValueAtTime(0.18 / (idx * 0.4 + 1), ctx.currentTime);
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
      nodesToStop.push(osc);
      otherNodes.push(g);
    });

    // Subtle slow harmonic shimmer
    let toggle = false;
    intervalId = window.setInterval(() => {
      if (!sharedCtx || !ambientMasterGain) return;
      toggle = !toggle;
      padFilter.frequency.setTargetAtTime(toggle ? 640 : 460, sharedCtx.currentTime, 1.5);
    }, 4500);
  }

  ambientCleanup = () => {
    if (intervalId !== null) window.clearInterval(intervalId);
    nodesToStop.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {
        // Ignore already stopped
      }
    });
    otherNodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // Ignore
      }
    });
  };
}
