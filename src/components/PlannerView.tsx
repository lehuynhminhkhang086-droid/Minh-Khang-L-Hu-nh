import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  ListFilter,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { StudyTask, TaskPriority, TaskStatus } from '../types/study';
import { TaskStats } from '../utils/studyLogic';

interface PlannerViewProps {
  tasks: StudyTask[];
  stats: TaskStats;
  onAddTask: (task: {
    title: string;
    subject: string;
    estimatedMinutes: number;
    scheduledTime: string;
    dueDate: string;
    priority: TaskPriority;
    notes: string;
  }) => void;
  onUpdateStatus: (id: string, status: TaskStatus) => void;
  onUpdateTimeSlot: (id: string, scheduledTime: string, estimatedMinutes: number) => void;
  onMoveTask: (id: string, direction: 'up' | 'down') => void;
  onDeleteTask: (id: string) => void;
  onSmartArrange: (startHour: number) => void;
  onPlayClick: () => void;
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  tasks,
  stats,
  onAddTask,
  onUpdateStatus,
  onUpdateTimeSlot,
  onMoveTask,
  onDeleteTask,
  onSmartArrange,
  onPlayClick,
}) => {
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const [startHour, setStartHour] = useState(19);
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Toán học');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [scheduledTime, setScheduledTime] = useState('19:30 - 20:00');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredTasks = tasks.filter((t) => (filter === 'all' ? true : t.status === filter));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Vui lòng nhập tên bài tập hoặc nhiệm vụ.');
      return;
    }
    onPlayClick();
    onAddTask({
      title: title.trim(),
      subject: subject.trim() || 'Chung',
      estimatedMinutes: Math.max(5, Math.min(300, Number(estimatedMinutes) || 25)),
      scheduledTime: scheduledTime.trim(),
      dueDate,
      priority,
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
    setFormError(null);
    setShowAddForm(false);
  };

  const donePct = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100);
  const halfPct = stats.total === 0 ? 0 : Math.round((stats.half / stats.total) * 100);
  const todoPct = stats.total === 0 ? 0 : Math.max(0, 100 - donePct - halfPct);

  return (
    <div className="space-y-6">
      {/* Statistics Summary Table & Visual Bar */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Bảng thống kê & phân chia kế hoạch học tập
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Theo dõi chính xác số bài đã hoàn thành, đang làm 50% và chưa bắt đầu.
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-semibold tabular-nums text-[var(--accent-text)]">
              {stats.completionPercent}%
            </span>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {stats.completedMinutes}/{stats.totalMinutes} phút hoàn thành
            </p>
          </div>
        </div>

        {/* Stacked Progress Bar */}
        <div className="h-3 w-full rounded-full overflow-hidden bg-[var(--surface-muted)] flex">
          <div
            style={{ width: `${donePct}%`, backgroundColor: 'var(--accent-color)' }}
            className="h-full transition-all duration-300"
            title={`Hoàn thành 100%: ${stats.done} bài`}
          />
          <div
            style={{ width: `${halfPct}%` }}
            className="h-full bg-amber-500/80 transition-all duration-300"
            title={`Hoàn thành 50%: ${stats.half} bài`}
          />
        </div>

        {/* Breakdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 py-3 flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Hoàn thành (100%)</span>
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              {stats.done} bài ({donePct}%)
            </span>
          </div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 py-3 flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Hoàn thành 50%</span>
            <span className="font-semibold tabular-nums text-amber-700 dark:text-amber-400">
              {stats.half} bài ({halfPct}%)
            </span>
          </div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 py-3 flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Chưa hoàn thành</span>
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              {stats.todo} bài ({todoPct}%)
            </span>
          </div>
        </div>
      </section>

      {/* Toolbar: Filters + Smart Arrange + Add Task */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--surface-muted)]" role="tablist" aria-label="Lọc nhiệm vụ">
            {(
              [
                ['all', `Tất cả (${stats.total})`],
                ['todo', `Chưa làm (${stats.todo})`],
                ['half', `Đang làm 50% (${stats.half})`],
                ['done', `Hoàn thành (${stats.done})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => {
                  onPlayClick();
                  setFilter(key);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <label htmlFor="start-hour-select">Bắt đầu lúc:</label>
              <select
                id="start-hour-select"
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2 py-1.5 text-xs text-[var(--text-primary)] tabular-nums"
              >
                {[6, 7, 8, 13, 14, 15, 18, 19, 20, 21].map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onSmartArrange(startHour);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              Sắp xếp hợp lý
            </button>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setShowAddForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm nhiệm vụ
            </button>
          </div>
        </div>

        {/* Add Task Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="task-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Tên bài tập / nhiệm vụ
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Ôn tập chương Đạo hàm..."
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="task-subject" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Môn học
                </label>
                <input
                  id="task-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="task-minutes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Thời lượng (phút)
                </label>
                <input
                  id="task-minutes"
                  type="number"
                  min={5}
                  max={300}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="task-slot" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Khung giờ dự kiến
                </label>
                <input
                  id="task-slot"
                  type="text"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  placeholder="19:30 - 20:00"
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="task-due" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Hạn chót
                </label>
                <input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="task-priority" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Độ ưu tiên
                </label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="high">Ưu tiên cao</option>
                  <option value="medium">Ưu tiên vừa</option>
                  <option value="low">Ưu tiên thấp</option>
                </select>
              </div>

              <div>
                <label htmlFor="task-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Ghi chú thêm
                </label>
                <input
                  id="task-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Trang sách, tài liệu..."
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] text-[var(--text-secondary)]"
              >
                Huỷ
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)]"
              >
                Lưu vào kế hoạch
              </button>
            </div>
          </form>
        )}

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--surface-border)] py-12 px-4 text-center space-y-2">
            <ListFilter className="w-6 h-6 mx-auto text-[var(--text-secondary)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Chưa có nhiệm vụ nào trong mục này
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Bạn có thể nhấn "Thêm nhiệm vụ" hoặc dán báo bài ở trang Tổng quan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-xl overflow-hidden">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="p-4 bg-[var(--surface-card)] hover:bg-[var(--surface-bg)]/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm font-semibold ${
                        task.status === 'done'
                          ? 'line-through text-[var(--text-secondary)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </h3>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)]">
                    <span>{task.subject}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{task.estimatedMinutes} phút</span>
                    {task.dueDate && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">Hạn {task.dueDate}</span>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span>
                      {task.priority === 'high'
                        ? 'Ưu tiên cao'
                        : task.priority === 'low'
                        ? 'Ưu tiên thấp'
                        : 'Ưu tiên vừa'}
                    </span>
                  </p>

                  {task.notes && (
                    <p className="text-xs text-[var(--text-secondary)]">{task.notes}</p>
                  )}
                </div>

                {/* Inline Time & Status Controls */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <div className="flex items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2 py-1">
                    <Clock className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    <input
                      type="text"
                      aria-label={`Khung giờ cho '${task.title}'`}
                      value={task.scheduledTime}
                      onChange={(e) =>
                        onUpdateTimeSlot(task.id, e.target.value, task.estimatedMinutes)
                      }
                      placeholder="19:00 - 19:30"
                      className="w-28 bg-transparent text-xs text-[var(--text-primary)] tabular-nums focus:outline-none"
                    />
                  </div>

                  {/* 3-State Segmented Completion Control: 0% / 50% / 100% */}
                  <div
                    className="flex items-center p-0.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-muted)]"
                    role="group"
                    aria-label={`Trạng thái hoàn thành của '${task.title}'`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(task.id, 'todo')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        task.status === 'todo'
                          ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      0%
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(task.id, 'half')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        task.status === 'half'
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(task.id, 'done')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        task.status === 'done'
                          ? 'bg-[var(--accent-color)] text-white shadow-sm'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      100%
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`Đưa '${task.title}' lên trên`}
                      onClick={() => {
                        onPlayClick();
                        onMoveTask(task.id, 'up');
                      }}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Đưa '${task.title}' xuống dưới`}
                      onClick={() => {
                        onPlayClick();
                        onMoveTask(task.id, 'down');
                      }}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xoá nhiệm vụ '${task.title}'`}
                      onClick={() => {
                        onPlayClick();
                        onDeleteTask(task.id);
                      }}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-red-600 hover:bg-[var(--surface-muted)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
