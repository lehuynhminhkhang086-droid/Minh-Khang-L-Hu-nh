import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SkipForward } from 'lucide-react';
import { playSuccessChime } from '../utils/audioEngine';

interface IntroSplashProps {
  isOpen: boolean;
  accentColor: string;
  taskCount: number;
  noteCount: number;
  soundVolume?: number;
  onComplete: () => void;
}

export const IntroSplash: React.FC<IntroSplashProps> = ({
  isOpen,
  accentColor,
  soundVolume = 0.6,
  onComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    completedRef.current = false;
    setProgress(5);

    const videoEl = videoRef.current;
    let detachUnlock: (() => void) | null = null;

    if (videoEl) {
      videoEl.currentTime = 0;
      videoEl.muted = false;
      videoEl.volume = Math.min(1, Math.max(0.25, soundVolume));

      videoEl.play().catch(() => {
        // Browser autoplay policy blocked unmuted audio before first interaction:
        // play smoothly and unmute immediately on any first click/keypress.
        videoEl.muted = true;
        videoEl.play().catch(() => {
          // Fallback timer below drives progress smoothly
        });

        const unlockAudio = () => {
          if (videoRef.current) {
            videoRef.current.muted = false;
            videoRef.current.volume = Math.min(1, Math.max(0.25, soundVolume));
            videoRef.current.play().catch(() => {});
          }
          window.removeEventListener('pointerdown', unlockAudio, true);
          window.removeEventListener('keydown', unlockAudio, true);
        };

        window.addEventListener('pointerdown', unlockAudio, true);
        window.addEventListener('keydown', unlockAudio, true);
        detachUnlock = () => {
          window.removeEventListener('pointerdown', unlockAudio, true);
          window.removeEventListener('keydown', unlockAudio, true);
        };
      });
    }

    const startTime = Date.now();
    const fallbackDurationMs = 9200;

    const tick = window.setInterval(() => {
      if (completedRef.current) return;
      const v = videoRef.current;
      if (v && Number.isFinite(v.duration) && v.duration > 0 && !v.paused) {
        const videoPct = Math.min(99, (v.currentTime / v.duration) * 100);
        setProgress((prev) => Math.max(prev, videoPct));
      } else {
        const elapsed = Date.now() - startTime;
        const timerPct = Math.min(100, (elapsed / fallbackDurationMs) * 100);
        setProgress((prev) => Math.max(prev, timerPct));
        if (timerPct >= 100) {
          finishIntro();
        }
      }
    }, 80);

    return () => {
      window.clearInterval(tick);
      if (detachUnlock) detachUnlock();
    };
  }, [isOpen, soundVolume]);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(100);
    playSuccessChime(soundVolume, true);
    window.setTimeout(() => {
      onComplete();
    }, 320);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="Màn hình giới thiệu và tải dữ liệu LumenStudy"
          className="fixed inset-0 z-[90] bg-white text-[#231F1B] overflow-hidden"
        >
          {/* Fullscreen Intro Video */}
          <video
            ref={videoRef}
            src="/assets/aistudio/video_LumenStudy_intro_00001__6706fb19.mp4"
            autoPlay
            playsInline
            preload="auto"
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (v && Number.isFinite(v.duration) && v.duration > 0) {
                const pct = Math.min(99, (v.currentTime / v.duration) * 100);
                setProgress((prev) => Math.max(prev, pct));
              }
            }}
            onEnded={finishIntro}
            onError={() => {
              // Fallback interval smoothly completes loading bar
            }}
            className="absolute inset-0 w-full h-full object-contain md:object-cover pointer-events-none select-none"
          />

          {/* Subtle Top-Right Skip Control */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              completedRef.current = true;
              setProgress(100);
              playSuccessChime(soundVolume, true);
              onComplete();
            }}
            aria-label="Bỏ qua intro"
            className="absolute top-4 right-4 z-10 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[#685F55] hover:text-[#231F1B] hover:bg-[#F6F2EA]/80 transition-colors"
          >
            <span>Bỏ qua</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          {/* Minimal Bottom Horizontal Loading Bar + Percentage */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-[min(88vw,640px)] flex items-center gap-3">
            <div
              role="progressbar"
              aria-label="Phần trăm tải dữ liệu"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              className="flex-1 h-2 rounded-full bg-[#EFE9DE] overflow-hidden"
            >
              <div
                className="h-full rounded-full transition-[width] duration-150 ease-out"
                style={{
                  width: `${Math.min(100, Math.max(0, progress))}%`,
                  backgroundColor: accentColor || '#2F5D50',
                }}
              />
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#231F1B] min-w-[3ch] text-right">
              {Math.round(progress)}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
