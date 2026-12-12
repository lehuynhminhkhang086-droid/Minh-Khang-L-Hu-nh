import {
  ACHIEVEMENTS_CATALOG,
  DAY_COLUMNS,
  DarkModeSetting,
  ProgressStats,
  StudyTask,
  StudyWorkspaceData,
  TimetableRow,
  createDefaultWorkspaceData,
  createEmptyCell,
} from '../types/study';

export interface TaskStats {
  total: number;
  done: number;
  half: number;
  todo: number;
  completionPercent: number;
  totalMinutes: number;
  completedMinutes: number;
}

export interface SmartReminder {
  id: string;
  timeLabel: string;
  title: string;
  detail: string;
  urgency: 'now' | 'upcoming' | 'info';
}

export function computeTaskStats(tasks: StudyTask[]): TaskStats {
  const total = tasks.length;
  let done = 0;
  let half = 0;
  let todo = 0;
  let totalMinutes = 0;
  let completedMinutes = 0;
  let weightedSum = 0;

  for (const t of tasks) {
    const mins = Math.max(1, Math.round(t.estimatedMinutes || 25));
    totalMinutes += mins;
    if (t.status === 'done') {
      done += 1;
      weightedSum += 1;
      completedMinutes += mins;
    } else if (t.status === 'half') {
      half += 1;
      weightedSum += 0.5;
      completedMinutes += Math.round(mins * 0.5);
    } else {
      todo += 1;
    }
  }

  const completionPercent = total === 0 ? 0 : Math.round((weightedSum / total) * 100);
  return {
    total,
    done,
    half,
    todo,
    completionPercent,
    totalMinutes,
    completedMinutes,
  };
}

function formatHHMM(totalMinutesFromMidnight: number): string {
  const wrapped = ((totalMinutesFromMidnight % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function arrangeTasksIntelligently(tasks: StudyTask[], startHour = 19): StudyTask[] {
  const priorityWeight: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const statusWeight: Record<string, number> = { half: 0, todo: 1, done: 2 };

  const sorted = [...tasks].sort((a, b) => {
    const sw = statusWeight[a.status] - statusWeight[b.status];
    if (sw !== 0) return sw;

    const dueA = a.dueDate || '9999-12-31';
    const dueB = b.dueDate || '9999-12-31';
    if (dueA !== dueB) return dueA.localeCompare(dueB);

    const pw = priorityWeight[a.priority] - priorityWeight[b.priority];
    if (pw !== 0) return pw;

    return a.estimatedMinutes - b.estimatedMinutes;
  });

  let cursorMinutes = startHour * 60;
  return sorted.map((task, idx) => {
    if (task.status === 'done') {
      return { ...task, orderIndex: idx };
    }
    const duration = Math.max(10, Math.min(180, Math.round(task.estimatedMinutes || 25)));
    const startStr = formatHHMM(cursorMinutes);
    const endStr = formatHHMM(cursorMinutes + duration);
    // Add 10 min soft break between study blocks
    cursorMinutes += duration + 10;
    return {
      ...task,
      orderIndex: idx,
      scheduledTime: `${startStr} - ${endStr}`,
    };
  });
}

export function generateSmartReminders(
  tasks: StudyTask[],
  timetable: TimetableRow[],
  now: Date = new Date()
): SmartReminder[] {
  const reminders: SmartReminder[] = [];
  const halfTasks = tasks.filter((t) => t.status === 'half');
  const urgentTodo = tasks.filter((t) => t.status === 'todo' && t.priority === 'high');
  const todayDayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
  const todayKey = todayDayMap[now.getDay()];

  if (halfTasks.length > 0) {
    const first = halfTasks[0];
    reminders.push({
      id: `rem-half-${first.id}`,
      timeLabel: first.scheduledTime || 'Ưu tiên hoàn tất',
      title: `Đang dở 50%: ${first.title}`,
      detail: `${first.subject} · Chỉ còn khoảng ${Math.max(10, Math.round(first.estimatedMinutes / 2))} phút để hoàn thành 100%.`,
      urgency: 'now',
    });
  }

  for (const t of urgentTodo.slice(0, 2)) {
    reminders.push({
      id: `rem-todo-${t.id}`,
      timeLabel: t.scheduledTime || (t.dueDate ? `Hạn ${t.dueDate}` : 'Hôm nay'),
      title: `Cần làm: ${t.title}`,
      detail: `${t.subject} · Dự kiến ${t.estimatedMinutes} phút · Ưu tiên cao.`,
      urgency: 'upcoming',
    });
  }

  for (const row of timetable) {
    const cell = row.cells?.[todayKey];
    if (cell && cell.subject.trim()) {
      reminders.push({
        id: `rem-tt-${row.id}`,
        timeLabel: row.timeLabel,
        title: `Lịch học: ${cell.subject}`,
        detail: cell.room ? `Địa điểm: ${cell.room}` : 'Theo thời khoá biểu hôm nay',
        urgency: 'info',
      });
    }
  }

  if (reminders.length === 0) {
    reminders.push({
      id: 'rem-clear',
      timeLabel: 'Thảnh thơi',
      title: 'Không có bài tập gấp hôm nay',
      detail: 'Bạn có thể dành 25 phút đọc sách hoặc ôn lại ghi chú nhanh.',
      urgency: 'info',
    });
  }

  return reminders.slice(0, 5);
}

export function shouldUseDarkAppearance(
  mode: DarkModeSetting,
  hour: number = new Date().getHours(),
  systemPrefersDark = false
): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return systemPrefersDark || hour >= 18 || hour < 6;
}

export function computeStreakAndAchievements(
  progress: ProgressStats,
  tasks: StudyTask[],
  notesCount: number,
  options: {
    addedMinutes?: number;
    completedPomodoro?: boolean;
    completedTask?: boolean;
    todayStr?: string;
  } = {}
): { nextProgress: ProgressStats; newlyUnlocked: string[] } {
  const todayStr = options.todayStr || new Date().toISOString().slice(0, 10);
  let streakCount = progress.streakCount;

  const didActivity = Boolean(options.completedPomodoro || options.completedTask || (options.addedMinutes ?? 0) > 0);
  if (didActivity) {
    if (!progress.lastStudyDate) {
      streakCount = 1;
    } else if (progress.lastStudyDate !== todayStr) {
      const prev = new Date(`${progress.lastStudyDate}T00:00:00Z`).getTime();
      const curr = new Date(`${todayStr}T00:00:00Z`).getTime();
      const diffDays = Math.round((curr - prev) / 86400000);
      streakCount = diffDays === 1 ? progress.streakCount + 1 : 1;
    } else if (streakCount === 0) {
      streakCount = 1;
    }
  }

  const longestStreak = Math.max(progress.longestStreak, streakCount);
  const totalStudyMinutes = progress.totalStudyMinutes + Math.max(0, options.addedMinutes ?? 0);
  const pomodoroCount = progress.pomodoroCount + (options.completedPomodoro ? 1 : 0);
  let points =
    progress.points +
    (options.completedTask ? 15 : 0) +
    (options.completedPomodoro ? 10 : 0);

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const activeOrDoneCount = tasks.filter((t) => t.status === 'done' || t.status === 'half').length;

  const unlockedSet = new Set(progress.unlockedAchievements);
  const newlyUnlocked: string[] = [];

  const checks: [string, boolean][] = [
    ['first-step', doneCount >= 1],
    ['half-way-hero', activeOrDoneCount >= 3],
    ['streak-3', streakCount >= 3],
    ['streak-7', streakCount >= 7],
    ['pomo-5', pomodoroCount >= 5],
    ['task-10', doneCount >= 10],
    ['note-keeper', notesCount >= 3],
  ];

  for (const [id, met] of checks) {
    if (met && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
      if (def) points += def.points;
    }
  }

  return {
    nextProgress: {
      streakCount,
      longestStreak,
      lastStudyDate: didActivity ? todayStr : progress.lastStudyDate,
      totalStudyMinutes,
      pomodoroCount,
      points,
      unlockedAchievements: Array.from(unlockedSet),
    },
    newlyUnlocked,
  };
}

export function exportTimetableToCsv(rows: TimetableRow[]): string {
  const headers = ['Khung giờ', ...DAY_COLUMNS.map((d) => d.label)];
  const lines = [headers.join(',')];
  for (const row of rows) {
    const cells = DAY_COLUMNS.map((d) => {
      const c = row.cells[d.key];
      const text = c?.subject ? (c.room ? `${c.subject} (${c.room})` : c.subject) : '';
      return `"${text.replace(/"/g, '""')}"`;
    });
    lines.push([`"${row.timeLabel.replace(/"/g, '""')}"`, ...cells].join(','));
  }
  return lines.join('\n');
}

export function validateBackupPayload(raw: unknown): StudyWorkspaceData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('File sao lưu không hợp lệ.');
  }
  const obj = raw as Partial<StudyWorkspaceData>;
  const defaults = createDefaultWorkspaceData();

  if (!obj.settings || !Array.isArray(obj.tasks) || !Array.isArray(obj.timetable)) {
    throw new Error('Cấu trúc dữ liệu bên trong file ZIP bị thiếu hoặc sai định dạng.');
  }

  const sanitizedTimetable: TimetableRow[] = obj.timetable.map((row, index) => {
    const cells = {
      mon: row.cells?.mon ?? createEmptyCell(),
      tue: row.cells?.tue ?? createEmptyCell(),
      wed: row.cells?.wed ?? createEmptyCell(),
      thu: row.cells?.thu ?? createEmptyCell(),
      fri: row.cells?.fri ?? createEmptyCell(),
      sat: row.cells?.sat ?? createEmptyCell(),
      sun: row.cells?.sun ?? createEmptyCell(),
    };
    return {
      id: row.id || `slot-${index + 1}`,
      rowIndex: typeof row.rowIndex === 'number' ? row.rowIndex : index,
      timeLabel: String(row.timeLabel || `Tiết ${index + 1}`),
      cells,
      createdAt: row.createdAt || new Date().toISOString(),
      updatedAt: row.updatedAt || new Date().toISOString(),
    };
  });

  return {
    version: 1,
    settings: { ...defaults.settings, ...obj.settings },
    progress: { ...defaults.progress, ...(obj.progress ?? {}) },
    tasks: obj.tasks.map((t, i) => ({
      id: t.id || `task-${i + 1}`,
      title: String(t.title || 'Nhiệm vụ'),
      subject: String(t.subject || 'Chung'),
      notes: String(t.notes || ''),
      estimatedMinutes: Math.max(1, Math.round(Number(t.estimatedMinutes) || 25)),
      scheduledTime: String(t.scheduledTime || ''),
      dueDate: String(t.dueDate || ''),
      priority: t.priority === 'high' || t.priority === 'low' ? t.priority : 'medium',
      status: t.status === 'done' || t.status === 'half' ? t.status : 'todo',
      orderIndex: typeof t.orderIndex === 'number' ? t.orderIndex : i,
      createdAt: t.createdAt || new Date().toISOString(),
      updatedAt: t.updatedAt || new Date().toISOString(),
    })),
    notes: Array.isArray(obj.notes) ? obj.notes : defaults.notes,
    timetable: sanitizedTimetable,
    reports: Array.isArray(obj.reports) ? obj.reports : [],
  };
}
