import React from 'react';
import { Award, CheckCircle2, Flame, Lock, Sparkles, Trophy } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG, ProgressStats } from '../types/study';

interface StreakRewardsViewProps {
  progress: ProgressStats;
  profileName: string;
  onCelebrateSample: () => void;
}

export const StreakRewardsView: React.FC<StreakRewardsViewProps> = ({
  progress,
  profileName,
  onCelebrateSample,
}) => {
  const unlockedSet = new Set(progress.unlockedAchievements);
  const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <div className="space-y-6">
      {/* Streak Hero */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-text)]">
            <Flame className="w-4 h-4" />
            <span>Hành trình giữ chuỗi của {profileName}</span>
          </div>
          <h2 className="text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {progress.streakCount} ngày liên tiếp
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Kỷ lục dài nhất: <strong className="tabular-nums">{progress.longestStreak} ngày</strong>
            <span aria-hidden="true"> · </span>
            Tổng thời gian tập trung:{' '}
            <strong className="tabular-nums">{progress.totalStudyMinutes} phút</strong>
            <span aria-hidden="true"> · </span>
            Điểm thưởng: <strong className="tabular-nums">{progress.points} điểm</strong>
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-3">
          <div className="flex items-center gap-2" aria-label="Tiến độ chuỗi trong tuần">
            {weekDays.map((day, idx) => {
              const active = idx < Math.min(7, progress.streakCount);
              return (
                <div
                  key={day}
                  className={`w-10 h-12 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                    active
                      ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{day}</span>
                  {active && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-text)]" />}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCelebrateSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
            Nghe nhạc & xem hiệu ứng nhận thưởng
          </button>
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--accent-text)]" />
              Bảng thành tựu & Phần thưởng
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Đã mở khoá {unlockedSet.size}/{ACHIEVEMENTS_CATALOG.length} cột mốc học tập.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-4 space-y-2 transition-colors ${
                  unlocked
                    ? 'border-[var(--accent-color)] bg-[var(--surface-bg)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)]/50 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
                    {unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                    {ach.badgeText}
                  </span>
                  <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    +{ach.points} điểm
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">{ach.title}</h4>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {ach.description}
                </p>
                <p className="text-[11px] font-medium text-[var(--text-secondary)] pt-1">
                  {unlocked ? 'Đã đạt thành tựu' : 'Đang tiến hành'}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
