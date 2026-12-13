import React, { useState } from 'react';
import { TaskStatus } from '../types/study';
import { TaskStats, computePieChartSegments } from '../utils/studyLogic';

interface StatsDonutChartProps {
  stats: TaskStats;
  compact?: boolean;
  activeFilter?: 'all' | TaskStatus;
  onSelectSegment?: (status: 'all' | TaskStatus) => void;
}

export const StatsDonutChart: React.FC<StatsDonutChartProps> = ({
  stats,
  compact = false,
  activeFilter,
  onSelectSegment,
}) => {
  const [hoveredKey, setHoveredKey] = useState<TaskStatus | null>(null);
  const segments = computePieChartSegments(stats);

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const activeSegment = hoveredKey ? segments.find((s) => s.key === hoveredKey) : null;

  return (
    <div
      className={`flex ${
        compact
          ? 'flex-col sm:flex-row items-center gap-5'
          : 'flex-col md:flex-row items-center gap-6 md:gap-8'
      }`}
    >
      {/* Circular Donut SVG */}
      <div
        className={`relative shrink-0 flex items-center justify-center ${
          compact ? 'w-36 h-36' : 'w-44 h-44'
        }`}
      >
        <svg
          viewBox="0 0 180 180"
          className="w-full h-full -rotate-90"
          role="img"
          aria-label={`Sơ đồ hình tròn thống kê: ${stats.done} bài hoàn thành 100%, ${stats.half} bài hoàn thành 50%, ${stats.todo} bài chưa hoàn thành`}
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="var(--surface-muted)"
            strokeWidth="22"
          />

          {stats.total > 0 &&
            segments.map((seg) => {
              if (seg.fraction <= 0) return null;
              const dashLength = seg.fraction * circumference;
              const dashOffset = -seg.offsetFraction * circumference;
              const isHighlighted = hoveredKey === seg.key || activeFilter === seg.key;

              return (
                <circle
                  key={seg.key}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHighlighted ? 26 : 22}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredKey(seg.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => {
                    if (!onSelectSegment) return;
                    onSelectSegment(activeFilter === seg.key ? 'all' : seg.key);
                  }}
                />
              );
            })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          {activeSegment ? (
            <>
              <span className="text-xl font-bold tabular-nums text-[var(--text-primary)]">
                {activeSegment.percent}%
              </span>
              <span className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight">
                {activeSegment.count} bài
              </span>
            </>
          ) : (
            <>
              <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {stats.completionPercent}%
              </span>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {stats.total} nhiệm vụ
              </span>
            </>
          )}
        </div>
      </div>

      {/* Legend Breakdown Rows */}
      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => {
          const isSelected = activeFilter === seg.key;
          const Tag = onSelectSegment ? 'button' : 'div';
          return (
            <Tag
              key={seg.key}
              {...(onSelectSegment
                ? {
                    type: 'button' as const,
                    onClick: () => onSelectSegment(isSelected ? 'all' : seg.key),
                  }
                : {})}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className={`w-full rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                isSelected
                  ? 'border-[var(--accent-color)] bg-[var(--accent-soft)]'
                  : 'border-[var(--surface-border)] bg-[var(--surface-bg)] hover:border-[var(--accent-color)]/60'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)] truncate">
                  {seg.label}
                </span>
              </span>
              <span className="text-xs sm:text-sm font-semibold tabular-nums text-[var(--text-primary)] shrink-0">
                {seg.count} bài ({seg.percent}%)
              </span>
            </Tag>
          );
        })}
      </div>
    </div>
  );
};
