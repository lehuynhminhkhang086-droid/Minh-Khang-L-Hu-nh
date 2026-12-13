import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Flame,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { QuickNote, StudyReport, TaskPriority } from '../types/study';
import { SmartReminder, TaskStats, getTimeOfDayTip } from '../utils/studyLogic';
import { StatsDonutChart } from './StatsDonutChart';

interface OverviewAndReportViewProps {
  appName: string;
  profileName: string;
  greetingText: string;
  stats: TaskStats;
  streakCount: number;
  points: number;
  reminders: SmartReminder[];
  notes: QuickNote[];
  reports: StudyReport[];
  onOpenCustomizer: () => void;
  onAddTasksFromReport: (
    items: Array<{
      title: string;
      subject: string;
      estimatedMinutes: number;
      dueDate?: string;
      priority: TaskPriority;
      notes?: string;
    }>,
    report?: StudyReport
  ) => void;
  onAddNote: (title: string, content: string, color: string) => void;
  onTogglePinNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onNavigateTab: (tab: 'planner' | 'pomodoro' | 'timetable' | 'rewards' | 'flashcards') => void;
  onPlayClick: () => void;
}

interface SummarizedTaskItem {
  title: string;
  subject: string;
  estimatedMinutes: number;
  dueDate?: string;
  priority: TaskPriority;
  notes?: string;
}

interface SummarizeResult {
  summary: string;
  keyReminders?: string[];
  tasks: SummarizedTaskItem[];
}

const SAMPLE_BAO_BAI = `Báo bài ngày mai:
1. Toán: Làm bài 1, 2, 3 trang 48 SGK Giải tích (nộp sáng mai).
2. Tiếng Anh: Học thuộc 15 từ vựng Unit 6 và hoàn thành bài tập Reading Workbook trang 32.
3. Ngữ Văn: Chuẩn bị dàn ý phân tích nhân vật cho tiết thảo luận thứ 5.
Nhắc nhở: Mang theo máy tính cầm tay và phiếu bài tập nhóm.`;

export const OverviewAndReportView: React.FC<OverviewAndReportViewProps> = ({
  appName,
  profileName,
  greetingText,
  stats,
  streakCount,
  points,
  reminders,
  notes,
  reports,
  onOpenCustomizer,
  onAddTasksFromReport,
  onAddNote,
  onTogglePinNote,
  onDeleteNote,
  onNavigateTab,
  onPlayClick,
}) => {
  const [rawReport, setRawReport] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] = useState<SummarizeResult | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteColor, setNoteColor] = useState('#F3ECE0');

  const [imgError, setImgError] = useState(false);

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    if (!rawReport.trim()) {
      setReportError('Vui lòng dán hoặc nhập nội dung báo bài trước khi tóm tắt.');
      return;
    }
    setIsSummarizing(true);
    setReportError(null);
    setAddedFeedback(false);
    try {
      const res = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: rawReport }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tóm tắt báo bài.');
      }
      setSummaryResult(data as SummarizeResult);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra khi tóm tắt.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleApplyTasks = () => {
    if (!summaryResult) return;
    onPlayClick();
    const reportRecord: StudyReport = {
      id: `report-${Date.now()}`,
      rawText: rawReport.trim().slice(0, 5000),
      summary: summaryResult.summary.slice(0, 2000),
      keyReminders: summaryResult.keyReminders,
      createdAt: new Date().toISOString(),
    };
    onAddTasksFromReport(summaryResult.tasks || [], reportRecord);
    setAddedFeedback(true);
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim() && !noteTitle.trim()) return;
    onPlayClick();
    onAddNote(noteTitle.trim() || 'Ghi chú nhanh', noteContent.trim(), noteColor);
    setNoteTitle('');
    setNoteContent('');
  };

  return (
    <div className="space-y-6">
      {/* Welcome & Personalized Typography Hero */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-ui-body text-xs font-medium tracking-wide text-[var(--text-secondary)]">
                  {appName} · Không gian học tập cá nhân
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onOpenCustomizer();
                  }}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
                >
                  Tuỳ chỉnh tên & font chữ
                </button>
              </div>

              <div className="space-y-1 pt-1">
                <p className="font-ui-body text-base sm:text-lg text-[var(--text-secondary)]">
                  {greetingText}
                </p>
                <h1
                  className="font-name-display text-4xl sm:text-5xl font-bold leading-tight text-[var(--text-primary)]"
                  style={{ textWrap: 'balance' }}
                >
                  {profileName}
                </h1>
              </div>

              <p className="font-ui-body text-sm text-[var(--text-secondary)] max-w-xl leading-relaxed">
                {getTimeOfDayTip()}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onNavigateTab('planner');
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-[var(--accent-color)] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                Mở bảng kế hoạch
              </button>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onNavigateTab('pomodoro');
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap shrink-0"
              >
                Bắt đầu Pomodoro
              </button>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onNavigateTab('flashcards');
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
              >
                Ôn Flashcards
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-[260px] bg-[var(--surface-muted)] border-t lg:border-t-0 lg:border-l border-[var(--surface-border)]">
            {!imgError ? (
              <img
                src="/src/assets/images/lumen_study_sanctuary_1797083396507.jpg"
                alt="Góc bàn học tối giản màu be và trắng với sổ tay mở và tách trà"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2 bg-gradient-to-br from-[#F6F2EA] to-[#EAE1D2] dark:from-[#23201C] dark:to-[#1B1916]">
                <BookOpen className="w-8 h-8 text-[var(--accent-text)]" />
                <span className="text-sm font-medium text-[var(--text-primary)]">Không gian học tập LumenStudy</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Circular Statistics Chart + Streak Summary */}
      <section aria-label="Bảng thống kê sơ đồ hình tròn" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Sơ đồ thống kê bài tập
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tỷ lệ hoàn thành 100%, đang làm 50% và chưa bắt đầu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onNavigateTab('planner');
              }}
              className="text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
            >
              Mở kế hoạch chi tiết
            </button>
          </div>
          <StatsDonutChart
            stats={stats}
            compact
            onSelectSegment={() => {
              onPlayClick();
              onNavigateTab('planner');
            }}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            onPlayClick();
            onNavigateTab('rewards');
          }}
          className="lg:col-span-4 text-left rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 flex flex-col justify-between gap-4 hover:border-[var(--accent-color)] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-medium">Chuỗi học tập & Phần thưởng</span>
            <Flame className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-bold tabular-nums text-[var(--text-primary)]">
              {streakCount} ngày
            </p>
            <p className="text-sm text-[var(--text-secondary)] tabular-nums">
              Điểm tích luỹ: <strong className="text-[var(--text-primary)]">{points} điểm</strong>
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--accent-text)]">
            Xem thành tựu & quà thưởng
          </span>
        </button>
      </section>

      {/* Main Split: Bao Bai AI Summarizer + Smart Schedule Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Bao Bai Summarizer */}
        <section className="lg:col-span-7 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Tóm tắt nội dung báo bài
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Dán tin nhắn báo bài của lớp để tóm tắt ý chính và tách thành nhiệm vụ học tập.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setRawReport(SAMPLE_BAO_BAI);
                setReportError(null);
              }}
              className="text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
            >
              Dùng báo bài mẫu
            </button>
          </div>

          <form onSubmit={handleSummarize} className="space-y-3">
            <label htmlFor="bao-bai-input" className="sr-only">
              Nội dung báo bài cần tóm tắt
            </label>
            <textarea
              id="bao-bai-input"
              rows={5}
              value={rawReport}
              onChange={(e) => setRawReport(e.target.value)}
              placeholder="Dán nội dung báo bài, đề cương hoặc dặn dò bài tập về nhà tại đây..."
              className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {rawReport.length}/8000 ký tự
              </span>
              <button
                type="submit"
                disabled={isSummarizing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-[var(--accent-color)] hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                {isSummarizing ? 'Đang tóm tắt...' : 'Tóm tắt & Tách nhiệm vụ'}
              </button>
            </div>
          </form>

          {reportError && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200"
            >
              {reportError}
            </div>
          )}

          {summaryResult && (
            <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent-text)]" />
                  Tóm tắt ngắn gọn
                </h3>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {summaryResult.summary}
                </p>
              </div>

              {summaryResult.keyReminders && summaryResult.keyReminders.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">Lưu ý quan trọng</p>
                  <ul className="list-disc pl-5 text-xs text-[var(--text-primary)] space-y-1">
                    {summaryResult.keyReminders.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summaryResult.tasks && summaryResult.tasks.length > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Nhiệm vụ tách được ({summaryResult.tasks.length} mục)
                    </p>
                    <button
                      type="button"
                      onClick={handleApplyTasks}
                      disabled={addedFeedback}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0"
                    >
                      {addedFeedback ? 'Đã thêm vào kế hoạch' : 'Thêm tất cả vào kế hoạch'}
                    </button>
                  </div>
                  <div className="divide-y divide-[var(--surface-border)] border border-[var(--surface-border)] rounded-xl bg-[var(--surface-card)]">
                    {summaryResult.tasks.map((t, i) => (
                      <div key={i} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {t.title}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t.subject} · {t.estimatedMinutes} phút · Ưu tiên{' '}
                            {t.priority === 'high' ? 'cao' : t.priority === 'low' ? 'thấp' : 'vừa'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {reports.length > 0 && (
            <div className="pt-2 border-t border-[var(--surface-border)] space-y-2">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Báo bài đã tóm tắt gần đây ({reports.length})
              </p>
              <div className="space-y-2">
                {reports.slice(0, 2).map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  >
                    <p className="line-clamp-2">{rep.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Smart Schedule Notifications + Quick Notes */}
        <div className="lg:col-span-5 space-y-6">
          {/* Smart Timeline Notifications */}
          <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--accent-text)]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Nhắc nhở thông minh dạng lịch trình
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onNavigateTab('timetable');
                }}
                className="text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
              >
                Thời khoá biểu
              </button>
            </div>

            <ol className="space-y-3">
              {reminders.map((rem) => (
                <li
                  key={rem.id}
                  className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium tabular-nums text-[var(--accent-text)]">
                      {rem.timeLabel}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {rem.urgency === 'now'
                        ? 'Cần làm ngay'
                        : rem.urgency === 'upcoming'
                        ? 'Sắp tới'
                        : 'Lịch trình'}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{rem.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{rem.detail}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Quick Notes */}
          <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Ghi chú nhanh
              </h2>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {notes.length} ghi chú
              </span>
            </div>

            <form onSubmit={handleCreateNote} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Tiêu đề ghi chú nhanh"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Tiêu đề ngắn..."
                  className="flex-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
                />
                <div className="flex items-center gap-1" role="group" aria-label="Chọn màu ghi chú">
                  {['#F3ECE0', '#E5EFEA', '#E6EEF6'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      aria-label={`Chọn màu nền ghi chú ${col}`}
                      onClick={() => setNoteColor(col)}
                      className={`w-6 h-6 rounded-full border ${
                        noteColor === col
                          ? 'ring-2 ring-[var(--accent-color)] border-transparent'
                          : 'border-[var(--surface-border)]'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                aria-label="Nội dung ghi chú nhanh"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Viết nhanh công thức, ý tưởng, dặn dò..."
                className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" />
                Lưu ghi chú
              </button>
            </form>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {notes.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-3 text-center">
                  Chưa có ghi chú nhanh nào.
                </p>
              ) : (
                notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl border border-[var(--surface-border)] p-3.5 space-y-1 text-neutral-900"
                    style={{
                      backgroundColor: note.color || '#F3ECE0',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-neutral-900">
                        {note.title}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={note.pinned ? `Bỏ ghim '${note.title}'` : `Ghim '${note.title}'`}
                          onClick={() => {
                            onPlayClick();
                            onTogglePinNote(note.id);
                          }}
                          className={`p-1 rounded hover:bg-black/5 ${
                            note.pinned ? 'text-[#2F5D50]' : 'text-neutral-600'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Xoá ghi chú '${note.title}'`}
                          onClick={() => {
                            onPlayClick();
                            onDeleteNote(note.id);
                          }}
                          className="p-1 rounded text-neutral-600 hover:text-red-700 hover:bg-black/5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-neutral-700 mt-1 whitespace-pre-wrap">
                      {note.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
