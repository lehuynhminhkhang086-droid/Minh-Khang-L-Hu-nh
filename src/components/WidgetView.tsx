import React from 'react';
import {
  Check,
  ExternalLink,
  PanelBottomOpen,
  Pause,
  Pin,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { QuickNote, StudyTask, TaskStatus, WidgetConfig } from '../types/study';

interface WidgetViewProps {
  isFloatingOpen: boolean;
  onToggleFloating: () => void;
  widgetConfig: WidgetConfig;
  onUpdateWidgetConfig: (patch: Partial<WidgetConfig>) => void;
  secondsLeft: number;
  isRunning: boolean;
  onToggleTimer: () => void;
  tasks: StudyTask[];
  pinnedNote: QuickNote | null;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void;
  onPlayClick: () => void;
}

export const WidgetView: React.FC<WidgetViewProps> = ({
  isFloatingOpen,
  onToggleFloating,
  widgetConfig,
  onUpdateWidgetConfig,
  secondsLeft,
  isRunning,
  onToggleTimer,
  tasks,
  pinnedNote,
  onUpdateTaskStatus,
  onPlayClick,
}) => {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeDisplay = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const openTasks = tasks.filter((t) => t.status !== 'done');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Widget Controls & Display Customization */}
      <section className="lg:col-span-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <PanelBottomOpen className="w-5 h-5 text-[var(--accent-text)]" />
            Widget màn hình học tập
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Bật khung Widget nổi cố định ở góc màn hình khi học bài, hoặc mở thành cửa sổ Widget riêng để theo dõi nhanh Pomodoro và bài cần làm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onToggleFloating();
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              isFloatingOpen
                ? 'border border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'text-white bg-[var(--accent-color)] hover:opacity-95'
            }`}
          >
            <PanelBottomOpen className="w-4 h-4" />
            {isFloatingOpen ? 'Đang bật Widget nổi (Nhấn để ẩn)' : 'Bật Widget nổi trên màn hình'}
          </button>

          <a
            href="/?widget=1"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onPlayClick}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-4 h-4 text-[var(--accent-text)]" />
            Mở cửa sổ Widget riêng
          </a>
        </div>

        <div className="border-t border-[var(--surface-border)] pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[var(--accent-text)]" />
            Tuỳ chỉnh nội dung hiển thị trên Widget
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                ['showTimer', 'Đồng hồ Pomodoro', 'Hiện đếm ngược & nút Học/Dừng'],
                ['showNextTask', 'Nhiệm vụ cần làm', 'Đánh dấu 50% / 100% trực tiếp'],
                ['showPinnedNote', 'Ghi chú đã ghim', 'Hiện nhanh công thức hoặc dặn dò'],
                ['compactMode', 'Chế độ siêu gọn', 'Thu nhỏ chiều cao Widget'],
              ] as const
            ).map(([key, title, desc]) => (
              <label
                key={key}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3 cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{title}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(widgetConfig[key])}
                  onChange={(e) => {
                    onPlayClick();
                    onUpdateWidgetConfig({ [key]: e.target.checked });
                  }}
                  className="accent-[var(--accent-color)] w-4 h-4 mt-0.5 shrink-0"
                />
              </label>
            ))}
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            Mẹo: Nhấn phím tắt <strong className="text-[var(--text-primary)]">Alt + W</strong> ở bất kỳ màn hình nào để bật/tắt nhanh Widget nổi.
          </p>
        </div>
      </section>

      {/* Right: Interactive Live Widget Preview */}
      <section className="lg:col-span-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Xem trước & thao tác trực tiếp Widget
          </h3>
          <span className="text-xs text-[var(--text-secondary)]">
            {isFloatingOpen ? 'Đang hiển thị nổi' : 'Chưa ghim nổi'}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-5 flex justify-center">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--accent-text)]">
                LumenStudy · Widget Học Tập
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {widgetConfig.compactMode ? 'Gọn' : 'Đầy đủ'}
              </span>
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)]"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isRunning ? 'Dừng' : 'Học'}
                </button>
              </div>
            )}

            {widgetConfig.showNextTask && (
              <div className="space-y-2 max-h-44 overflow-y-auto overscroll-contain pr-1">
                {openTasks.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Tất cả bài tập hiện tại đã hoàn thành.
                  </p>
                ) : (
                  openTasks.slice(0, widgetConfig.compactMode ? 1 : 3).map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 space-y-1.5"
                    >
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {task.title}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          {task.subject} · {task.estimatedMinutes}p
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onUpdateTaskStatus(task.id, 'half')}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                              task.status === 'half'
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'border-[var(--surface-border)] text-[var(--text-secondary)]'
                            }`}
                          >
                            50%
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateTaskStatus(task.id, 'done')}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-white bg-[var(--accent-color)]"
                          >
                            <Check className="w-3 h-3" />
                            100%
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {widgetConfig.showPinnedNote && !widgetConfig.compactMode && pinnedNote && (
              <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-text)]">
                  <Pin className="w-3 h-3" />
                  <span>{pinnedNote.title}</span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                  {pinnedNote.content}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
