import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arrangeTasksIntelligently,
  computeStreakAndAchievements,
  computeTaskStats,
  exportTimetableToCsv,
  generateSmartReminders,
  shouldUseDarkAppearance,
  validateBackupPayload,
} from './studyLogic';
import { createDefaultWorkspaceData, StudyTask } from '../types/study';

test('computeTaskStats counts todo, half (50%), and done (100%) accurately', () => {
  const now = '2026-12-12T00:00:00.000Z';
  const tasks: StudyTask[] = [
    {
      id: '1',
      title: 'Toán',
      subject: 'Toán',
      notes: '',
      estimatedMinutes: 60,
      scheduledTime: '',
      dueDate: '2026-12-12',
      priority: 'high',
      status: 'done',
      orderIndex: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: '2',
      title: 'Anh',
      subject: 'Anh',
      notes: '',
      estimatedMinutes: 40,
      scheduledTime: '',
      dueDate: '2026-12-12',
      priority: 'medium',
      status: 'half',
      orderIndex: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: '3',
      title: 'Lý',
      subject: 'Lý',
      notes: '',
      estimatedMinutes: 20,
      scheduledTime: '',
      dueDate: '2026-12-13',
      priority: 'low',
      status: 'todo',
      orderIndex: 2,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const stats = computeTaskStats(tasks);
  assert.equal(stats.total, 3);
  assert.equal(stats.done, 1);
  assert.equal(stats.half, 1);
  assert.equal(stats.todo, 1);
  assert.equal(stats.completionPercent, 50); // (1 + 0.5 + 0) / 3 = 50%
  assert.equal(stats.totalMinutes, 120);
  assert.equal(stats.completedMinutes, 80); // 60 + 20
});

test('arrangeTasksIntelligently puts half-done tasks first and assigns non-overlapping slots', () => {
  const now = '2026-12-12T00:00:00.000Z';
  const tasks: StudyTask[] = [
    {
      id: 'a',
      title: 'Low Todo',
      subject: 'Sinh',
      notes: '',
      estimatedMinutes: 30,
      scheduledTime: '',
      dueDate: '2026-12-15',
      priority: 'low',
      status: 'todo',
      orderIndex: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'b',
      title: 'Half Task',
      subject: 'Toán',
      notes: '',
      estimatedMinutes: 40,
      scheduledTime: '',
      dueDate: '2026-12-14',
      priority: 'medium',
      status: 'half',
      orderIndex: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'c',
      title: 'High Urgent Todo',
      subject: 'Văn',
      notes: '',
      estimatedMinutes: 25,
      scheduledTime: '',
      dueDate: '2026-12-12',
      priority: 'high',
      status: 'todo',
      orderIndex: 2,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const arranged = arrangeTasksIntelligently(tasks, 19);
  assert.equal(arranged[0].id, 'b');
  assert.equal(arranged[0].scheduledTime, '19:00 - 19:40');
  assert.equal(arranged[1].id, 'c');
  assert.equal(arranged[1].scheduledTime, '19:50 - 20:15');
  assert.equal(arranged[2].id, 'a');
  assert.equal(arranged[2].scheduledTime, '20:25 - 20:55');
});

test('computeStreakAndAchievements increments consecutive day streak and unlocks achievements', () => {
  const seed = createDefaultWorkspaceData();
  const baseProgress = {
    ...seed.progress,
    streakCount: 2,
    longestStreak: 2,
    lastStudyDate: '2026-12-11',
    pomodoroCount: 4,
    unlockedAchievements: [],
  };

  const { nextProgress, newlyUnlocked } = computeStreakAndAchievements(baseProgress, seed.tasks, 3, {
    addedMinutes: 25,
    completedPomodoro: true,
    completedTask: true,
    todayStr: '2026-12-12',
  });

  assert.equal(nextProgress.streakCount, 3);
  assert.equal(nextProgress.pomodoroCount, 5);
  assert.ok(newlyUnlocked.includes('streak-3'));
  assert.ok(newlyUnlocked.includes('pomo-5'));
  assert.ok(newlyUnlocked.includes('note-keeper'));
});

test('shouldUseDarkAppearance respects auto schedule and explicit overrides', () => {
  assert.equal(shouldUseDarkAppearance('light', 23, true), false);
  assert.equal(shouldUseDarkAppearance('dark', 10, false), true);
  assert.equal(shouldUseDarkAppearance('auto', 20, false), true);
  assert.equal(shouldUseDarkAppearance('auto', 10, false), false);
  assert.equal(shouldUseDarkAppearance('auto', 10, true), true);
});

test('validateBackupPayload restores valid backup and rejects malformed payloads', () => {
  const seed = createDefaultWorkspaceData();
  const restored = validateBackupPayload(JSON.parse(JSON.stringify(seed)));
  assert.equal(restored.settings.profileName, seed.settings.profileName);
  assert.equal(restored.tasks.length, seed.tasks.length);
  assert.throws(() => validateBackupPayload({ invalid: true }));
});

test('generateSmartReminders and exportTimetableToCsv produce valid outputs', () => {
  const seed = createDefaultWorkspaceData();
  const reminders = generateSmartReminders(seed.tasks, seed.timetable, new Date('2026-12-12T10:00:00Z'));
  assert.ok(reminders.length > 0);
  const csv = exportTimetableToCsv(seed.timetable);
  assert.ok(csv.includes('Thứ 2'));
  assert.ok(csv.includes('Toán Giải tích'));
});

test('computePieChartSegments calculates exact fractions and 100% total for donut chart', async () => {
  const { computePieChartSegments } = await import('./studyLogic');
  const segments = computePieChartSegments({
    total: 4,
    done: 1,
    half: 1,
    todo: 2,
    completionPercent: 38,
    totalMinutes: 120,
    completedMinutes: 45,
  });
  assert.equal(segments.length, 3);
  assert.equal(segments[0].percent, 25);
  assert.equal(segments[1].percent, 25);
  assert.equal(segments[2].percent, 50);
  assert.equal(segments[0].offsetFraction, 0);
  assert.equal(segments[1].offsetFraction, 0.25);
  assert.equal(segments[2].offsetFraction, 0.5);

  const emptySegments = computePieChartSegments({
    total: 0,
    done: 0,
    half: 0,
    todo: 0,
    completionPercent: 0,
    totalMinutes: 0,
    completedMinutes: 0,
  });
  assert.equal(emptySegments.every((s) => s.fraction === 0 && s.percent === 0), true);
});

test('getTimeOfDayTip and validateBackupPayload preserve flashcards', async () => {
  const { getTimeOfDayTip } = await import('./studyLogic');
  assert.ok(getTimeOfDayTip(8).includes('Buổi sáng'));
  assert.ok(getTimeOfDayTip(20).includes('Buổi tối'));
  const seed = createDefaultWorkspaceData();
  const restored = validateBackupPayload(JSON.parse(JSON.stringify(seed)));
  assert.equal(restored.flashcards?.length, seed.flashcards?.length);
});

test('compareSemver and migrateWorkspaceForUpdate preserve user data across app updates', async () => {
  const { compareSemver, migrateWorkspaceForUpdate } = await import('./studyLogic');
  assert.equal(compareSemver('1.5.0', '1.4.0'), 1);
  assert.equal(compareSemver('1.4.0', '1.4.0'), 0);
  assert.equal(compareSemver('1.3.9', '1.4.0'), -1);

  const legacyData = {
    version: 1,
    settings: {
      profileName: 'Lan Anh',
      greetingText: 'Chào buổi sáng,',
      nameFont: 'Lora',
      uiFont: 'Be Vietnam Pro',
      themeColor: '#A44A54',
      themeSurface: 'blush-clay',
      darkMode: 'light' as const,
      autoSave: true,
      ecoMode: false,
      soundEnabled: true,
      soundVolume: 0.6,
      bellStyle: 'celesta' as const,
      storageMode: 'local' as const,
      pomodoroConfig: { focusMinutes: 45, shortBreakMinutes: 10, longBreakMinutes: 20 },
    },
    progress: {
      streakCount: 12,
      longestStreak: 12,
      lastStudyDate: '2026-12-12',
      totalStudyMinutes: 540,
      pomodoroCount: 15,
      points: 320,
      unlockedAchievements: ['first-step', 'streak-7'],
    },
    tasks: [],
    notes: [],
    timetable: [],
    reports: [],
  };

  const migrated = migrateWorkspaceForUpdate(legacyData);
  assert.equal(migrated.settings.profileName, 'Lan Anh');
  assert.equal(migrated.settings.themeColor, '#A44A54');
  assert.equal(migrated.settings.pomodoroConfig.focusMinutes, 45);
  assert.equal(migrated.settings.ambientLoop, true);
  assert.equal(migrated.progress.streakCount, 12);
  assert.equal(migrated.progress.points, 320);
  assert.equal(migrated.tasks.length, 0); // Keeps user's actual empty task list, does not overwrite
  assert.ok(Array.isArray(migrated.flashcards));
});

