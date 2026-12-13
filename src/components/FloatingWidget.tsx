import React from 'react';
import { Check, Maximize2, Pause, Pin, Play, X } from 'lucide-react';
import { QuickNote, StudyTask, TaskStatus, WidgetConfig } from '../types/study';

interface FloatingWidgetProps {
  isOpen: boolean;
  isStandaloneWidget: boolean;
  widgetConfig?: WidgetConfig;
  secondsLeft: number;
  isRunning: boolean;
  activeTask: StudyTask | null;
  pinnedNote?: QuickNote | null;
  onToggleTimer: () => void;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void;
  onCloseWidget: () => void;
}

export const FloatingWidget: React.FC<FloatingWidgetProps> = ({
  isOpen,
  isStandaloneWidget,
  widgetConfig = { showTimer: true, showNextTask: true, showPinnedNote: true, compactMode: false },
  secondsLeft,
  isRunning,
  activeTask,
  pinnedNote,
  onToggleTimer,
  onUpdateTaskStatus,
  onCloseWidget,
}) => {
  if (!isOpen && !isStandaloneWidget) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeDisplay = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <aside
      aria-label="Widget học tập"
      className={
        isStandaloneWidget
          ? 'min-h-screen flex items-center justify-center p-4 bg-[var(--surface-bg)]'
          : 'fixed bottom-5 left-5 z-40 w-80 max-h-[70vh] overflow-y-auto overscroll-contain sidebar-hover-scroll rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-xl p-4 space-y-3'
      }
    >
      <div
        className={
          isStandaloneWidget
            ? 'w-full max-w-sm rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 space-y-3 shadow-lg'
            : 'space-y-3'
        }
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--accent-text)]">
            LumenStudy · Widget Học Tập
          </span>
          {!isStandaloneWidget ? (
            <button
              type="button"
              aria-label="Đóng Widget"
              onClick={onCloseWidget}
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <a
              href="/"
              className="inline-flex items-center gap-1 text-xs text-[var(--accent-text)] hover:underline"
            >
              <Maximize2 className="w-3 h-3" />
              Mở đầy đủ
            </a>
          )}
        </div>

        {widgetConfig.showTimer && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 py-2.5">
            <div>
              <p className="text-[11px] text-[var(--text-secondary)]">Pomodoro</p>
              <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {timeDisplay}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTimer}
              aria-label={isRunning ? 'Tạm dừng Pomodoro trên Widget' : 'Bắt đầu Pomodoro trên Widget'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)]"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isRunning ? 'Dừng' : 'Học'}
            </button>
          </div>
        )}

        {widgetConfig.showNextTask &&
          (activeTask ? (
            <div className="space-y-2 pt-0.5">
              <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                {activeTask.title}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {activeTask.subject} · {activeTask.estimatedMinutes}p
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateTaskStatus(activeTask.id, 'half')}
                    className={`px-2 py-1 rounded text-[11px] font-medium border ${
                      activeTask.status === 'half'
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'border-[var(--surface-border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTaskStatus(activeTask.id, 'done')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-white bg-[var(--accent-color)]"
                  >
                    <Check className="w-3 h-3" />
                    100%
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Tất cả bài tập hiện tại đã hoàn thành.
            </p>
          ))}

        {widgetConfig.showPinnedNote && !widgetConfig.compactMode && pinnedNote && (
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-text)]">
              <Pin className="w-3 h-3" />
              <span className="truncate">{pinnedNote.title}</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
              {pinnedNote.content}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
