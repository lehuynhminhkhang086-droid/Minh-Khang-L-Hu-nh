import React, { useState } from 'react';
import {
  Bell,
  CloudRain,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { AmbientSoundStyle, BellStyle, PomodoroConfig, StudyTask } from '../types/study';
import { playGentleBell } from '../utils/audioEngine';

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

interface PomodoroViewProps {
  config: PomodoroConfig;
  phase: PomodoroPhase;
  secondsLeft: number;
  isRunning: boolean;
  bellStyle: BellStyle;
  soundVolume: number;
  soundEnabled: boolean;
  ambientSound: AmbientSoundStyle;
  ambientVolume: number;
  ambientLoop: boolean;
  tasks: StudyTask[];
  activeTaskId: string | null;
  onSelectActiveTask: (id: string | null) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSwitchPhase: (phase: PomodoroPhase) => void;
  onUpdateConfig: (next: PomodoroConfig) => void;
  onUpdateSound: (patch: {
    bellStyle?: BellStyle;
    soundVolume?: number;
    soundEnabled?: boolean;
    ambientSound?: AmbientSoundStyle;
    ambientVolume?: number;
    ambientLoop?: boolean;
  }) => void;
  onPlayClick: () => void;
}

const BELL_OPTIONS: { id: BellStyle; label: string; desc: string }[] = [
  { id: 'soft-chime', label: 'Chuông ấm dịu', desc: 'Hợp âm chuông gió êm ái' },
  { id: 'wooden-marimba', label: 'Marimba gỗ', desc: 'Âm gõ tre mộc tự nhiên' },
  { id: 'singing-bowl', label: 'Bát hát thiền', desc: 'Ngân vang nhẹ, thư giãn sâu' },
  { id: 'raindrop', label: 'Giọt mưa thanh', desc: 'Âm đàn hạc dịu nhẹ' },
  { id: 'wind-chime', label: 'Chuông gió trúc', desc: 'Ngũ cung dịu êm không gắt' },
  { id: 'celesta', label: 'Đàn Celesta', desc: 'Trong trẻo như hộp nhạc' },
];

const AMBIENT_OPTIONS: { id: AmbientSoundStyle; label: string; desc: string }[] = [
  { id: 'paper-walls', label: 'Paper Walls at Daybreak', desc: 'Nhạc nền piano & guitar du dương chính thức' },
  { id: 'none', label: 'Tắt nhạc nền', desc: 'Không gian tĩnh lặng' },
  { id: 'soft-rain', label: 'Mưa nhẹ ngoài hiên', desc: 'Âm mưa lọc ấm thư giãn' },
  { id: 'warm-lofi', label: 'Hợp âm Lo-Fi ấm', desc: 'Nhạc đệm nhẹ dễ tập trung' },
  { id: 'forest-breeze', label: 'Gió rừng & suối', desc: 'Tiếng gió nhẹ tự nhiên' },
];

export const PomodoroView: React.FC<PomodoroViewProps> = ({
  config,
  phase,
  secondsLeft,
  isRunning,
  bellStyle,
  soundVolume,
  soundEnabled,
  ambientSound,
  ambientVolume,
  ambientLoop,
  tasks,
  activeTaskId,
  onSelectActiveTask,
  onToggleRun,
  onReset,
  onSwitchPhase,
  onUpdateConfig,
  onUpdateSound,
  onPlayClick,
}) => {
  const [zenMode, setZenMode] = useState(false);

  const totalSeconds =
    (phase === 'focus'
      ? config.focusMinutes
      : phase === 'shortBreak'
      ? config.shortBreakMinutes
      : config.longBreakMinutes) * 60;

  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds)) : 0;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeDisplay = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const openTasks = tasks.filter((t) => t.status !== 'done');
  const activeTaskObj = openTasks.find((t) => t.id === activeTaskId) || null;

  return (
    <>
      {zenMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chế độ tập trung sâu Zen"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center p-6 bg-[var(--surface-bg)] text-[var(--text-primary)]"
        >
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setZenMode(false);
            }}
            className="absolute top-6 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)]"
          >
            <Minimize2 className="w-4 h-4" />
            Thoát chế độ Zen
          </button>

          <div className="flex flex-col items-center gap-6 text-center max-w-md w-full">
            <span className="text-xs font-medium text-[var(--accent-text)]">
              Chế độ Tập trung Sâu ·{' '}
              {phase === 'focus' ? 'Đang học' : phase === 'shortBreak' ? 'Nghỉ ngắn' : 'Nghỉ dài'}
            </span>

            <div className="relative w-72 h-72 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
                <circle cx="120" cy="120" r={radius} fill="none" stroke="var(--surface-muted)" strokeWidth="10" />
                <circle
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke="var(--accent-color)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-6xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {timeDisplay}
                </span>
                {activeTaskObj && (
                  <span className="text-xs text-[var(--text-secondary)] mt-2 px-6 truncate max-w-[230px]">
                    {activeTaskObj.title}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onReset}
                aria-label="Đặt lại đồng hồ"
                className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-secondary)]"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onToggleRun}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-semibold text-white bg-[var(--accent-color)]"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isRunning ? 'Tạm dừng' : 'Bắt đầu học'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Timer Card */}
        <section className="lg:col-span-7 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 sm:p-8 flex flex-col items-center gap-6">
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-muted)]"
              role="tablist"
              aria-label="Chế độ Pomodoro"
            >
              {(
                [
                  ['focus', 'Tập trung'],
                  ['shortBreak', 'Nghỉ ngắn'],
                  ['longBreak', 'Nghỉ dài'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={phase === key}
                  onClick={() => {
                    onPlayClick();
                    onSwitchPhase(key);
                  }}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    phase === key
                      ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setZenMode(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              Chế độ Zen
            </button>
          </div>

          {/* SVG Progress Ring */}
          <div className="relative w-60 h-60 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="var(--surface-muted)"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="var(--accent-color)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {phase === 'focus'
                  ? 'Đang tập trung'
                  : phase === 'shortBreak'
                  ? 'Thư giãn mắt'
                  : 'Nghỉ giải lao'}
              </span>
              <span className="text-5xl font-semibold tabular-nums tracking-tight text-[var(--text-primary)] mt-1">
                {timeDisplay}
              </span>
            </div>
          </div>

          {/* Active Task Picker */}
          <div className="w-full max-w-sm">
            <label
              htmlFor="pomodoro-task-select"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1 text-center"
            >
              Nhiệm vụ đang gắn với phiên học
            </label>
            <select
              id="pomodoro-task-select"
              value={activeTaskId || ''}
              onChange={(e) => onSelectActiveTask(e.target.value || null)}
              className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="">Tự do (không gắn bài cụ thể)</option>
              {openTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.subject})
                </option>
              ))}
            </select>
          </div>

          {/* Timer Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReset}
              aria-label="Đặt lại đồng hồ Pomodoro"
              className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleRun}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-semibold text-white bg-[var(--accent-color)] hover:opacity-95 transition-opacity"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Tạm dừng' : 'Bắt đầu học'}
            </button>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onSwitchPhase(phase === 'focus' ? 'shortBreak' : 'focus');
              }}
              aria-label="Chuyển sang phiên tiếp theo"
              className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* Right Column: Custom Durations, Gentle Bell & Focus Soundscape */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Tuỳ chỉnh thời gian (phút)
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="pomo-focus-min" className="block text-xs text-[var(--text-secondary)] mb-1">
                  Tập trung
                </label>
                <input
                  id="pomo-focus-min"
                  type="number"
                  min={1}
                  max={180}
                  value={config.focusMinutes}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      focusMinutes: Math.max(1, Math.min(180, Number(e.target.value) || 25)),
                    })
                  }
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="pomo-short-min" className="block text-xs text-[var(--text-secondary)] mb-1">
                  Nghỉ ngắn
                </label>
                <input
                  id="pomo-short-min"
                  type="number"
                  min={1}
                  max={60}
                  value={config.shortBreakMinutes}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                    })
                  }
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="pomo-long-min" className="block text-xs text-[var(--text-secondary)] mb-1">
                  Nghỉ dài
                </label>
                <input
                  id="pomo-long-min"
                  type="number"
                  min={1}
                  max={90}
                  value={config.longBreakMinutes}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      longBreakMinutes: Math.max(1, Math.min(90, Number(e.target.value) || 15)),
                    })
                  }
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: 'Cổ điển 25/5', f: 25, s: 5, l: 15 },
                { label: 'Chuyên sâu 50/10', f: 50, s: 10, l: 20 },
                { label: 'Nhanh 15/3', f: 15, s: 3, l: 10 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onUpdateConfig({
                      focusMinutes: preset.f,
                      shortBreakMinutes: preset.s,
                      longBreakMinutes: preset.l,
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          {/* Ambient Focus Soundscape */}
          <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Music className="w-4 h-4 text-[var(--accent-text)]" />
                Nhạc nền tập trung dịu nhẹ
              </h2>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ambientLoop}
                  onChange={(e) => {
                    onPlayClick();
                    onUpdateSound({ ambientLoop: e.target.checked });
                  }}
                  className="accent-[var(--accent-color)]"
                />
                <Repeat className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                Vòng lặp
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AMBIENT_OPTIONS.map((amb) => (
                <button
                  key={amb.id}
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onUpdateSound({ ambientSound: amb.id, soundEnabled: true });
                  }}
                  className={`text-left rounded-xl border p-3 transition-colors ${
                    amb.id === 'paper-walls' ? 'sm:col-span-2' : ''
                  } ${
                    ambientSound === amb.id
                      ? 'border-[var(--accent-color)] bg-[var(--accent-soft)]'
                      : 'border-[var(--surface-border)] bg-[var(--surface-bg)]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{amb.label}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{amb.desc}</p>
                </button>
              ))}
            </div>
            {ambientSound !== 'none' && (
              <div className="flex items-center gap-3 pt-1">
                <CloudRain className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                <input
                  type="range"
                  aria-label="Âm lượng nhạc nền tập trung"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={ambientVolume}
                  onChange={(e) => onUpdateSound({ ambientVolume: Number(e.target.value) })}
                  className="flex-1 accent-[var(--accent-color)]"
                />
                <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                  {Math.round(ambientVolume * 100)}%
                </span>
              </div>
            )}
          </section>

          {/* Gentle Bell Selector */}
          <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--accent-text)]" />
                Chuông báo dịu nhẹ & Âm thanh
              </h2>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => onUpdateSound({ soundEnabled: e.target.checked })}
                  className="accent-[var(--accent-color)]"
                />
                Bật âm thanh
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BELL_OPTIONS.map((bell) => (
                <button
                  key={bell.id}
                  type="button"
                  onClick={() => {
                    onUpdateSound({ bellStyle: bell.id });
                    playGentleBell(bell.id, soundVolume, true);
                  }}
                  className={`text-left rounded-xl border p-3 transition-colors ${
                    bellStyle === bell.id
                      ? 'border-[var(--accent-color)] bg-[var(--accent-soft)]'
                      : 'border-[var(--surface-border)] bg-[var(--surface-bg)]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{bell.label}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{bell.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Volume2 className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              <input
                type="range"
                aria-label="Âm lượng chuông và nhạc tương tác"
                min={0.1}
                max={1}
                step={0.05}
                value={soundVolume}
                onChange={(e) => onUpdateSound({ soundVolume: Number(e.target.value) })}
                className="flex-1 accent-[var(--accent-color)]"
              />
              <button
                type="button"
                onClick={() => playGentleBell(bellStyle, soundVolume, true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                Nghe thử
              </button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
};
