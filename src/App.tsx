import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  Award,
  CalendarDays,
  CheckSquare,
  Cloud,
  Download,
  Layers,
  LayoutDashboard,
  Maximize2,
  Minimize2,
  Moon,
  Music,
  Palette,
  PanelBottomOpen,
  Power,
  Save,
  Sparkles,
  Sun,
  Timer,
  VolumeX,
} from 'lucide-react';
import {
  AmbientSoundStyle,
  BellStyle,
  DayKey,
  FlashcardItem,
  PomodoroConfig,
  QuickNote,
  StudyReport,
  StudyTask,
  StudyWorkspaceData,
  THEME_SURFACE_PRESETS,
  TaskPriority,
  TaskStatus,
  TimetableCell,
  UserProfileSettings,
  WidgetConfig,
  createBlankWorkspaceData,
  createDefaultWorkspaceData,
  createEmptyCell,
} from './types/study';
import {
  APP_VERSION,
  arrangeTasksIntelligently,
  compareSemver,
  computeStreakAndAchievements,
  computeTaskStats,
  generateSmartReminders,
  migrateWorkspaceForUpdate,
  shouldUseDarkAppearance,
} from './utils/studyLogic';
import {
  playFarewellMelody,
  playFlipCardSound,
  playGentleBell,
  playHalfProgressChime,
  playRewardMelody,
  playSoftClick,
  playTabTap,
  startAmbientSound,
  stopAmbientSound,
  updateAmbientVolume,
} from './utils/audioEngine';
import {
  deleteNoteFromCloud,
  deleteTaskFromCloud,
  deleteTimetableRowFromCloud,
  fetchCloudHasData,
  pushFullWorkspaceToCloud,
  saveReportToCloud,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuth,
  subscribeWorkspaceRealtime,
} from './firebase';
import { LogoMark } from './components/LogoMark';
import { AmbientEffectsLayer } from './components/AmbientEffectsLayer';
import { OverviewAndReportView } from './components/OverviewAndReportView';
import { PlannerView } from './components/PlannerView';
import { FlashcardsView } from './components/FlashcardsView';
import { ExcelTimetableView } from './components/ExcelTimetableView';
import { PomodoroPhase, PomodoroView } from './components/PomodoroView';
import { StreakRewardsView } from './components/StreakRewardsView';
import { PlatformAndBackupView } from './components/PlatformAndBackupView';
import { WidgetView } from './components/WidgetView';
import { SettingsModal } from './components/SettingsModal';
import { FloatingWidget } from './components/FloatingWidget';
import { ChatbotDrawer } from './components/ChatbotDrawer';
import { FarewellOverlay } from './components/FarewellOverlay';
import { IntroSplash } from './components/IntroSplash';
import { UpdateCheckInfo, UpdateModal } from './components/UpdateModal';

type NavTab =
  | 'overview'
  | 'planner'
  | 'flashcards'
  | 'timetable'
  | 'pomodoro'
  | 'widget'
  | 'rewards'
  | 'platform';

const STORAGE_KEY = 'lumenstudy_workspace_v1';
const VERSION_STORAGE_KEY = 'lumenstudy_installed_version';

function loadInitialWorkspace(): StudyWorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultWorkspaceData();
    const parsed = JSON.parse(raw) as Partial<StudyWorkspaceData>;
    return migrateWorkspaceForUpdate(parsed);
  } catch {
    return createDefaultWorkspaceData();
  }
}

export default function App() {
  const [workspace, setWorkspace] = useState<StudyWorkspaceData>(loadInitialWorkspace);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);
  const [isFarewellOpen, setIsFarewellOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [installedVersion, setInstalledVersion] = useState<string>(() => {
    try {
      return localStorage.getItem(VERSION_STORAGE_KEY) || APP_VERSION;
    } catch {
      return APP_VERSION;
    }
  });
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckInfo | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [dismissedUpdateVersion, setDismissedUpdateVersion] = useState<string | null>(null);

  // Firebase Auth & Sync State
  const [user, setUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const isRemoteUpdateRef = useRef(false);
  const cloudSyncTimerRef = useRef<number | null>(null);

  // Pomodoro State (timestamp-delta based to minimize CPU & battery drain)
  const [pomoPhase, setPomoPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(
    () => workspace.settings.pomodoroConfig.focusMinutes * 60
  );
  const [isPomoRunning, setIsPomoRunning] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(
    () => workspace.tasks.find((t) => t.status !== 'done')?.id || null
  );
  const endTimestampRef = useRef<number | null>(null);

  // URL params (?widget=1, ?autostart=1)
  const searchParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const isStandaloneWidget = searchParams.get('widget') === '1';
  const shouldSkipIntro = searchParams.get('autostart') === '1' || isStandaloneWidget;
  const [showIntro, setShowIntro] = useState<boolean>(() => !shouldSkipIntro);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const checkForUpdates = useCallback(
    async (manual = false) => {
      try {
        setIsCheckingUpdate(true);
        const res = await fetch(`/api/updates/check?current=${encodeURIComponent(installedVersion)}`);
        if (!res.ok) return;
        const data = (await res.json()) as UpdateCheckInfo;
        setUpdateInfo(data);
        if (manual) {
          if (data.hasUpdate) {
            setDismissedUpdateVersion(null);
            setIsUpdateModalOpen(true);
          } else {
            showToast(`Bạn đang dùng phiên bản mới nhất (v${installedVersion}).`);
          }
        }
      } catch {
        if (manual) {
          showToast('Không thể kiểm tra cập nhật lúc này. Hãy thử lại sau.');
        }
      } finally {
        setIsCheckingUpdate(false);
      }
    },
    [installedVersion, showToast]
  );

  // Preserve user data on version upgrade & check Docker/server updates
  useEffect(() => {
    try {
      const prevVersion = localStorage.getItem(VERSION_STORAGE_KEY);
      if (prevVersion && compareSemver(APP_VERSION, prevVersion) > 0) {
        const migrated = migrateWorkspaceForUpdate(workspace);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        localStorage.setItem(VERSION_STORAGE_KEY, APP_VERSION);
        setInstalledVersion(APP_VERSION);
        setWorkspace(migrated);
        showToast(`Đã cập nhật lên v${APP_VERSION} — toàn bộ dữ liệu học tập đã được giữ nguyên!`);
      } else if (!prevVersion) {
        localStorage.setItem(VERSION_STORAGE_KEY, APP_VERSION);
      }
    } catch {
      // Ignore storage errors
    }

    if (!isStandaloneWidget) {
      checkForUpdates(false);
    }
  }, []);

  const handlePreserveAndApplyUpdate = useCallback(
    async (targetVersion: string) => {
      const migrated = migrateWorkspaceForUpdate(workspace);
      setWorkspace(migrated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        localStorage.setItem(VERSION_STORAGE_KEY, targetVersion);
        setHasUnsavedChanges(false);
      } catch {
        // Ignore storage quota errors
      }
      if (user && migrated.settings.storageMode === 'cloud') {
        try {
          await pushFullWorkspaceToCloud(user, migrated);
        } catch {
          // Ignore sync errors so local update still completes
        }
      }
      setInstalledVersion(targetVersion);
      setUpdateInfo((prev) => (prev ? { ...prev, hasUpdate: false, currentClientVersion: targetVersion } : prev));
      triggerCelebration(`Đã cập nhật lên v${targetVersion} và bảo toàn toàn bộ dữ liệu của bạn!`);
    },
    [workspace, user, showToast]
  );

  const handleDownloadExeSafe = useCallback(
    async (downloadUrl: string, fileName?: string | null) => {
      const migrated = migrateWorkspaceForUpdate(workspace);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      } catch {
        // Ignore storage errors
      }
      if (user && migrated.settings.storageMode === 'cloud') {
        try {
          await pushFullWorkspaceToCloud(user, migrated);
        } catch {
          // Non-fatal
        }
      }
      const link = document.createElement('a');
      link.href = downloadUrl;
      if (fileName) link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Đã lưu an toàn dữ liệu và bắt đầu tải tệp cài đặt .exe.');
    },
    [workspace, user, showToast]
  );

  const triggerPlayClick = useCallback(() => {
    playSoftClick(workspace.settings.soundVolume, workspace.settings.soundEnabled);
  }, [workspace.settings.soundVolume, workspace.settings.soundEnabled]);

  const triggerTabTap = useCallback(() => {
    playTabTap(workspace.settings.soundVolume, workspace.settings.soundEnabled);
  }, [workspace.settings.soundVolume, workspace.settings.soundEnabled]);

  const triggerCelebration = useCallback(
    (label?: string) => {
      playRewardMelody(workspace.settings.soundVolume, workspace.settings.soundEnabled);
      if (!workspace.settings.ecoMode) {
        confetti({
          particleCount: 55,
          spread: 68,
          origin: { y: 0.72 },
          colors: [workspace.settings.themeColor, '#C88D44', '#E4DDD1', '#FFFFFF'],
        });
      }
      if (label) {
        showToast(label);
      }
    },
    [workspace.settings.soundVolume, workspace.settings.soundEnabled, workspace.settings.ecoMode, workspace.settings.themeColor, showToast]
  );

  // Apply dynamic theme CSS variables, fonts, dark mode, and eco mode
  useEffect(() => {
    const root = document.documentElement;
    const { settings } = workspace;

    const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    const useDark = shouldUseDarkAppearance(settings.darkMode, new Date().getHours(), systemDark);
    root.classList.toggle('dark', useDark);
    root.classList.toggle('eco-mode', Boolean(settings.ecoMode));

    const surfacePreset =
      THEME_SURFACE_PRESETS.find((p) => p.id === settings.themeSurface) ||
      THEME_SURFACE_PRESETS[0];

    if (!useDark) {
      root.style.setProperty('--surface-bg', surfacePreset.bg);
      root.style.setProperty('--surface-card', surfacePreset.card);
      root.style.setProperty('--surface-border', surfacePreset.border);
    } else {
      root.style.removeProperty('--surface-bg');
      root.style.removeProperty('--surface-card');
      root.style.removeProperty('--surface-border');
    }

    root.style.setProperty('--accent-color', settings.themeColor || '#2F5D50');
    root.style.setProperty('--ui-font', `'${settings.uiFont}', system-ui, sans-serif`);
    root.style.setProperty('--name-font', `'${settings.nameFont}', Georgia, serif`);
  }, [workspace.settings]);

  // Ambient focus soundscape controller (waits until intro splash finishes)
  useEffect(() => {
    const ambient = workspace.settings.ambientSound || 'none';
    if (!workspace.settings.soundEnabled || ambient === 'none' || isStandaloneWidget || showIntro) {
      stopAmbientSound();
      return;
    }
    startAmbientSound(
      ambient,
      workspace.settings.ambientVolume ?? 0.45,
      true,
      workspace.settings.ambientLoop ?? true
    );
    return () => {
      stopAmbientSound();
    };
  }, [
    workspace.settings.ambientSound,
    workspace.settings.soundEnabled,
    workspace.settings.ambientLoop,
    isStandaloneWidget,
    showIntro,
  ]);

  useEffect(() => {
    updateAmbientVolume(workspace.settings.ambientVolume ?? 0.45);
  }, [workspace.settings.ambientVolume]);

  // Auto-Save to localStorage & debounced Firestore sync
  useEffect(() => {
    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }

    if (workspace.settings.autoSave) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
        setHasUnsavedChanges(false);
      } catch {
        // Ignore storage quota warnings
      }

      if (user && workspace.settings.storageMode === 'cloud') {
        if (cloudSyncTimerRef.current) {
          window.clearTimeout(cloudSyncTimerRef.current);
        }
        cloudSyncTimerRef.current = window.setTimeout(async () => {
          try {
            setIsSyncing(true);
            await pushFullWorkspaceToCloud(user, workspace);
            setLastSyncedAt(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
          } catch (err) {
            console.error(err);
          } finally {
            setIsSyncing(false);
          }
        }, 1200);
      }
    } else {
      setHasUnsavedChanges(true);
    }
  }, [workspace, user]);

  const handleManualSave = useCallback(async () => {
    triggerPlayClick();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
      setHasUnsavedChanges(false);
      if (user && workspace.settings.storageMode === 'cloud') {
        setIsSyncing(true);
        await pushFullWorkspaceToCloud(user, workspace);
        setLastSyncedAt(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
      }
      showToast('Đã lưu toàn bộ dữ liệu học tập.');
    } finally {
      setIsSyncing(false);
    }
  }, [workspace, user, triggerPlayClick, showToast]);

  // Auth & Real-time Firestore subscription
  useEffect(() => {
    let unsubRealtime: (() => void) | null = null;

    const unsubAuth = subscribeAuth(async (nextUser) => {
      setUser(nextUser);
      if (unsubRealtime) {
        unsubRealtime();
        unsubRealtime = null;
      }

      if (nextUser) {
        try {
          setIsSyncing(true);
          const hasCloud = await fetchCloudHasData(nextUser.uid);
          if (!hasCloud) {
            await pushFullWorkspaceToCloud(nextUser, workspace);
          }
          unsubRealtime = subscribeWorkspaceRealtime(nextUser.uid, {
            onWorkspace: (partial) => {
              isRemoteUpdateRef.current = true;
              setWorkspace((prev) => ({
                ...prev,
                settings: partial.settings ? { ...prev.settings, ...partial.settings } : prev.settings,
                progress: partial.progress ? { ...prev.progress, ...partial.progress } : prev.progress,
              }));
              setLastSyncedAt(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
            },
            onTasks: (cloudTasks) => {
              if (cloudTasks.length === 0) return;
              isRemoteUpdateRef.current = true;
              setWorkspace((prev) => ({ ...prev, tasks: cloudTasks }));
            },
            onNotes: (cloudNotes) => {
              if (cloudNotes.length === 0) return;
              isRemoteUpdateRef.current = true;
              setWorkspace((prev) => ({ ...prev, notes: cloudNotes }));
            },
            onTimetable: (cloudRows) => {
              if (cloudRows.length === 0) return;
              isRemoteUpdateRef.current = true;
              setWorkspace((prev) => ({ ...prev, timetable: cloudRows }));
            },
          });
        } catch (err) {
          console.error(err);
        } finally {
          setIsSyncing(false);
        }
      }
    });

    return () => {
      unsubAuth();
      if (unsubRealtime) unsubRealtime();
    };
  }, []);

  // Pomodoro tick loop
  const completePomodoroSession = useCallback(() => {
    setIsPomoRunning(false);
    endTimestampRef.current = null;
    playGentleBell(
      workspace.settings.bellStyle,
      workspace.settings.soundVolume,
      workspace.settings.soundEnabled
    );

    if (pomoPhase === 'focus') {
      setWorkspace((prev) => {
        const { nextProgress, newlyUnlocked } = computeStreakAndAchievements(
          prev.progress,
          prev.tasks,
          prev.notes.length,
          {
            addedMinutes: prev.settings.pomodoroConfig.focusMinutes,
            completedPomodoro: true,
          }
        );
        if (newlyUnlocked.length > 0) {
          triggerCelebration('Mở khoá thành tựu mới từ phiên Pomodoro!');
        } else {
          showToast('Hoàn thành phiên Pomodoro! Nghỉ ngơi nhẹ nhàng nhé.');
        }
        return { ...prev, progress: nextProgress };
      });
      setPomoPhase('shortBreak');
      setSecondsLeft(workspace.settings.pomodoroConfig.shortBreakMinutes * 60);
    } else {
      showToast('Hết giờ nghỉ! Sẵn sàng cho phiên học tiếp theo.');
      setPomoPhase('focus');
      setSecondsLeft(workspace.settings.pomodoroConfig.focusMinutes * 60);
    }
  }, [
    pomoPhase,
    workspace.settings.bellStyle,
    workspace.settings.soundVolume,
    workspace.settings.soundEnabled,
    workspace.settings.pomodoroConfig,
    triggerCelebration,
    showToast,
  ]);

  useEffect(() => {
    if (!isPomoRunning) return;
    endTimestampRef.current = Date.now() + secondsLeft * 1000;

    const timer = window.setInterval(() => {
      if (!endTimestampRef.current) return;
      const diff = Math.max(0, Math.round((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff <= 0) {
        window.clearInterval(timer);
        completePomodoroSession();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPomoRunning, completePomodoroSession]);

  const handleToggleFullscreen = useCallback(async () => {
    triggerPlayClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      showToast('Trình duyệt hiện tại không cho phép bật toàn màn hình.');
    }
  }, [triggerPlayClick, showToast]);

  const handleOpenFarewell = useCallback(() => {
    playFarewellMelody(workspace.settings.soundVolume, workspace.settings.soundEnabled);
    setIsFarewellOpen(true);
  }, [workspace.settings.soundVolume, workspace.settings.soundEnabled]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'p') {
        e.preventDefault();
        setIsPomoRunning((p) => !p);
      } else if (k === 'd') {
        e.preventDefault();
        setWorkspace((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            darkMode: prev.settings.darkMode === 'dark' ? 'light' : 'dark',
          },
        }));
      } else if (k === 'f') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (k === 'w') {
        e.preventDefault();
        setIsWidgetOpen((p) => !p);
      } else if (k === 'q') {
        e.preventDefault();
        handleOpenFarewell();
      } else if (e.key === '/') {
        e.preventDefault();
        setIsSettingsOpen((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleFullscreen, handleOpenFarewell]);

  // Computed metrics
  const stats = useMemo(() => computeTaskStats(workspace.tasks), [workspace.tasks]);
  const reminders = useMemo(
    () => generateSmartReminders(workspace.tasks, workspace.timetable),
    [workspace.tasks, workspace.timetable]
  );

  // Handlers
  const updateSettings = (patch: Partial<UserProfileSettings>) => {
    setWorkspace((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleAddTask = (input: {
    title: string;
    subject: string;
    estimatedMinutes: number;
    scheduledTime: string;
    dueDate: string;
    priority: TaskPriority;
    notes: string;
  }) => {
    const now = new Date().toISOString();
    const newTask: StudyTask = {
      id: `task-${Date.now()}`,
      ...input,
      status: 'todo',
      orderIndex: workspace.tasks.length,
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    showToast(`Đã thêm "${input.title}" vào kế hoạch.`);
  };

  const handleAddTasksFromReport = (
    items: Array<{
      title: string;
      subject: string;
      estimatedMinutes: number;
      dueDate?: string;
      priority: TaskPriority;
      notes?: string;
    }>,
    report?: StudyReport
  ) => {
    const now = new Date().toISOString();
    const mapped: StudyTask[] = items.map((item, idx) => ({
      id: `task-${Date.now()}-${idx}`,
      title: item.title,
      subject: item.subject || 'Chung',
      notes: item.notes || '',
      estimatedMinutes: Math.max(5, Math.min(300, Math.round(item.estimatedMinutes || 25))),
      scheduledTime: '',
      dueDate: item.dueDate || now.slice(0, 10),
      priority: item.priority || 'medium',
      status: 'todo',
      orderIndex: idx,
      createdAt: now,
      updatedAt: now,
    }));

    setWorkspace((prev) => ({
      ...prev,
      tasks: [...mapped, ...prev.tasks].map((t, idx) => ({ ...t, orderIndex: idx })),
      reports: report ? [report, ...prev.reports].slice(0, 20) : prev.reports,
    }));

    if (user && report && workspace.settings.storageMode === 'cloud') {
      saveReportToCloud(user.uid, report).catch(console.error);
    }

    triggerCelebration(`Đã thêm ${mapped.length} nhiệm vụ từ báo bài vào kế hoạch!`);
  };

  const handleUpdateTaskStatus = (id: string, status: TaskStatus) => {
    setWorkspace((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      const wasDone = target?.status === 'done';
      const nextTasks = prev.tasks.map((t) =>
        t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
      );

      if (status === 'done' && !wasDone) {
        const { nextProgress, newlyUnlocked } = computeStreakAndAchievements(
          prev.progress,
          nextTasks,
          prev.notes.length,
          { completedTask: true, addedMinutes: target?.estimatedMinutes || 15 }
        );
        triggerCelebration(
          newlyUnlocked.length > 0
            ? 'Tuyệt vời! Bạn vừa hoàn thành bài tập và mở khoá thành tựu mới!'
            : `Hoàn thành 100%: ${target?.title || 'Nhiệm vụ'}!`
        );
        return { ...prev, tasks: nextTasks, progress: nextProgress };
      } else if (status === 'half' && target?.status !== 'half') {
        playHalfProgressChime(workspace.settings.soundVolume, workspace.settings.soundEnabled);
        return { ...prev, tasks: nextTasks };
      } else {
        triggerPlayClick();
        return { ...prev, tasks: nextTasks };
      }
    });
  };

  const handleUpdateTimeSlot = (id: string, scheduledTime: string, estimatedMinutes: number) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? { ...t, scheduledTime, estimatedMinutes, updatedAt: new Date().toISOString() }
          : t
      ),
    }));
  };

  const handleMoveTask = (id: string, direction: 'up' | 'down') => {
    setWorkspace((prev) => {
      const idx = prev.tasks.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.tasks.length) return prev;
      const copy = [...prev.tasks];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return {
        ...prev,
        tasks: copy.map((t, i) => ({ ...t, orderIndex: i })),
      };
    });
  };

  const handleDeleteTask = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (user && workspace.settings.storageMode === 'cloud') {
      deleteTaskFromCloud(user.uid, id).catch(console.error);
    }
  };

  const handleSmartArrange = (startHour: number) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: arrangeTasksIntelligently(prev.tasks, startHour),
    }));
    showToast('Đã sắp xếp các nhiệm vụ và phân chia khung giờ hợp lý!');
  };

  const handleAddNote = (title: string, content: string, color: string) => {
    const now = new Date().toISOString();
    const newNote: QuickNote = {
      id: `note-${Date.now()}`,
      title,
      content,
      color,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => {
      const nextNotes = [newNote, ...prev.notes];
      const { nextProgress, newlyUnlocked } = computeStreakAndAchievements(
        prev.progress,
        prev.tasks,
        nextNotes.length
      );
      if (newlyUnlocked.length > 0) {
        triggerCelebration('Mở khoá thành tựu Sổ tay ngăn nắp!');
      }
      return { ...prev, notes: nextNotes, progress: nextProgress };
    });
  };

  const handleTogglePinNote = (id: string) => {
    setWorkspace((prev) => {
      const updated = prev.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
      updated.sort((a, b) => Number(b.pinned) - Number(a.pinned));
      return { ...prev, notes: updated };
    });
  };

  const handleDeleteNote = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    if (user && workspace.settings.storageMode === 'cloud') {
      deleteNoteFromCloud(user.uid, id).catch(console.error);
    }
  };

  // Flashcards handlers
  const handleAddFlashcard = (front: string, back: string, subject: string) => {
    const newCard: FlashcardItem = {
      id: `fc-${Date.now()}`,
      front,
      back,
      subject,
      mastered: false,
      createdAt: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      flashcards: [newCard, ...(prev.flashcards || [])],
    }));
    showToast('Đã thêm thẻ ghi nhớ mới vào bộ ôn tập.');
  };

  const handleToggleFlashcardMastered = (id: string, mastered: boolean) => {
    setWorkspace((prev) => {
      const nextCards = (prev.flashcards || []).map((c) =>
        c.id === id ? { ...c, mastered } : c
      );
      if (mastered) {
        triggerCelebration('Tuyệt vời! Bạn vừa thuộc thêm một thẻ kiến thức (+5 điểm).');
        return {
          ...prev,
          flashcards: nextCards,
          progress: {
            ...prev.progress,
            points: prev.progress.points + 5,
          },
        };
      }
      triggerPlayClick();
      return { ...prev, flashcards: nextCards };
    });
  };

  const handleDeleteFlashcard = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      flashcards: (prev.flashcards || []).filter((c) => c.id !== id),
    }));
  };

  const handleFlipFlashcardSound = () => {
    playFlipCardSound(workspace.settings.soundVolume, workspace.settings.soundEnabled);
  };

  // Timetable handlers
  const handleUpdateTimetableCell = (rowId: string, day: DayKey, cell: TimetableCell) => {
    setWorkspace((prev) => ({
      ...prev,
      timetable: prev.timetable.map((row) =>
        row.id === rowId
          ? {
              ...row,
              cells: { ...row.cells, [day]: cell },
              updatedAt: new Date().toISOString(),
            }
          : row
      ),
    }));
  };

  const handleUpdateTimeLabel = (rowId: string, label: string) => {
    setWorkspace((prev) => ({
      ...prev,
      timetable: prev.timetable.map((row) =>
        row.id === rowId
          ? { ...row, timeLabel: label, updatedAt: new Date().toISOString() }
          : row
      ),
    }));
  };

  const handleAddTimetableRow = () => {
    const now = new Date().toISOString();
    const nextIdx = workspace.timetable.length;
    setWorkspace((prev) => ({
      ...prev,
      timetable: [
        ...prev.timetable,
        {
          id: `slot-${Date.now()}`,
          rowIndex: nextIdx,
          timeLabel: `Tiết ${nextIdx + 1}`,
          cells: {
            mon: createEmptyCell(),
            tue: createEmptyCell(),
            wed: createEmptyCell(),
            thu: createEmptyCell(),
            fri: createEmptyCell(),
            sat: createEmptyCell(),
            sun: createEmptyCell(),
          },
          createdAt: now,
          updatedAt: now,
        },
      ],
    }));
  };

  const handleDeleteTimetableRow = (rowId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      timetable: prev.timetable
        .filter((r) => r.id !== rowId)
        .map((r, i) => ({ ...r, rowIndex: i })),
    }));
    if (user && workspace.settings.storageMode === 'cloud') {
      deleteTimetableRowFromCloud(user.uid, rowId).catch(console.error);
    }
  };

  const activeWidgetTask =
    workspace.tasks.find((t) => t.id === activeTaskId) ||
    workspace.tasks.find((t) => t.status !== 'done') ||
    null;

  const pinnedWidgetNote =
    workspace.notes.find((n) => n.pinned) || workspace.notes[0] || null;

  const widgetConfig: WidgetConfig = workspace.settings.widgetConfig ?? {
    showTimer: true,
    showNextTask: true,
    showPinnedNote: true,
    compactMode: false,
  };

  // Standalone Widget Mode (?widget=1)
  if (isStandaloneWidget) {
    return (
      <FloatingWidget
        isOpen={true}
        isStandaloneWidget={true}
        widgetConfig={widgetConfig}
        secondsLeft={secondsLeft}
        isRunning={isPomoRunning}
        activeTask={activeWidgetTask}
        pinnedNote={pinnedWidgetNote}
        onToggleTimer={() => setIsPomoRunning((p) => !p)}
        onUpdateTaskStatus={handleUpdateTaskStatus}
        onCloseWidget={() => {}}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Tổng quan & Báo bài', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'planner', label: 'Kế hoạch & Thống kê', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'flashcards', label: 'Ôn Flashcards', icon: <Layers className="w-4 h-4" /> },
    { id: 'timetable', label: 'Thời khoá biểu', icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'pomodoro', label: 'Pomodoro & Chuông', icon: <Timer className="w-4 h-4" /> },
    { id: 'widget', label: 'Widget', icon: <PanelBottomOpen className="w-4 h-4" /> },
    { id: 'rewards', label: 'Chuỗi & Thành tựu', icon: <Award className="w-4 h-4" /> },
    { id: 'platform', label: 'Sao lưu & Đồng bộ', icon: <Archive className="w-4 h-4" /> },
  ];

  const isDarkNow = shouldUseDarkAppearance(workspace.settings.darkMode);
  const activeAmbient = workspace.settings.ambientSound || 'none';
  const isEco = Boolean(workspace.settings.ecoMode);

  return (
    <div className="min-h-screen relative overflow-x-hidden flex flex-col lg:flex-row bg-[var(--surface-bg)] text-[var(--text-primary)]">
      <AmbientEffectsLayer
        effectStyle={workspace.settings.effectStyle || 'gentle-aura'}
        ecoMode={isEco}
      />

      {/* Fixed Desktop Taskbar / Sidebar Navigation (scrolls on mouse wheel hover) */}
      <aside
        aria-label="Thanh tác vụ ứng dụng"
        className="relative lg:w-64 shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto sidebar-hover-scroll border-b lg:border-b-0 lg:border-r border-[var(--surface-border)] bg-[var(--surface-card)] flex flex-col justify-between z-30"
      >
        <div className="p-4 lg:p-5 space-y-5">
          {/* App Brand Zone (Clean Normal Font) */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <LogoMark className="w-9 h-9" />
              <span className="font-ui-body text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                LumenStudy
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenFarewell}
              aria-label="Tắt app và xem lời chào tạm biệt"
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] text-[var(--text-secondary)]"
            >
              <Power className="w-3.5 h-3.5" />
              Tắt
            </button>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerTabTap();
                    setActiveTab(item.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                    active
                      ? 'bg-[var(--accent-color)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom Controls */}
        <div className="hidden lg:flex flex-col gap-2.5 p-5 border-t border-[var(--surface-border)]">
          <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2">
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {user
                ? `Gmail: ${user.email}`
                : workspace.settings.storageMode === 'local'
                ? 'Đang lưu tại máy (Local)'
                : 'Chưa đăng nhập Gmail'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerPlayClick();
              setIsSettingsOpen(true);
            }}
            className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
          >
            <Palette className="w-3.5 h-3.5 text-[var(--accent-text)]" />
            Đổi màu, font & tuỳ chỉnh
          </button>

          <button
            type="button"
            onClick={handleOpenFarewell}
            className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            <Power className="w-3.5 h-3.5" />
            Tắt App (Chào tạm biệt)
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Workspace Bar */}
        <header className="lg:sticky lg:top-0 lg:z-20 px-4 sm:px-6 lg:px-8 py-3 border-b border-[var(--surface-border)] bg-[var(--surface-card)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
            {!workspace.settings.autoSave && (
              <button
                type="button"
                onClick={handleManualSave}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                  hasUnsavedChanges
                    ? 'bg-[var(--accent-color)] text-white'
                    : 'border border-[var(--surface-border)] text-[var(--text-secondary)]'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                {hasUnsavedChanges ? 'Lưu ngay' : 'Đã lưu'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {updateInfo?.hasUpdate && (
              <button
                type="button"
                onClick={() => {
                  triggerPlayClick();
                  setIsUpdateModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--accent-color)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>v{updateInfo.latestVersion}</span>
              </button>
            )}

            <button
              type="button"
              aria-label={
                activeAmbient !== 'none' && workspace.settings.soundEnabled
                  ? 'Tắt nhạc nền đang phát'
                  : 'Bật nhạc nền Paper Walls (Lặp)'
              }
              onClick={() => {
                triggerPlayClick();
                if (activeAmbient !== 'none' && workspace.settings.soundEnabled) {
                  updateSettings({ ambientSound: 'none' });
                } else {
                  updateSettings({
                    soundEnabled: true,
                    ambientSound: 'paper-walls',
                    ambientLoop: true,
                  });
                }
              }}
              className={`p-2 rounded-xl border bg-[var(--surface-bg)] transition-colors ${
                activeAmbient !== 'none' && workspace.settings.soundEnabled
                  ? 'border-[var(--accent-color)] text-[var(--accent-text)]'
                  : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Bật/tắt nhanh nhạc nền Paper Walls (Vòng lặp)"
            >
              {activeAmbient !== 'none' && workspace.settings.soundEnabled ? (
                <Music className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              aria-label="Mở mục Widget"
              onClick={() => {
                triggerTabTap();
                setActiveTab('widget');
              }}
              className={`p-2 rounded-xl border bg-[var(--surface-bg)] transition-colors ${
                activeTab === 'widget' || isWidgetOpen
                  ? 'border-[var(--accent-color)] text-[var(--accent-text)]'
                  : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Mục Widget (Alt+W bật nổi)"
            >
              <PanelBottomOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              aria-label={isDarkNow ? 'Chuyển sang giao diện Sáng Be' : 'Chuyển sang chế độ Tối'}
              onClick={() => {
                triggerPlayClick();
                updateSettings({ darkMode: isDarkNow ? 'light' : 'dark' });
              }}
              className="p-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Chế độ Sáng/Tối (Alt+D)"
            >
              {isDarkNow ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Mở toàn màn hình'}
              onClick={handleToggleFullscreen}
              className="p-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              title="Toàn màn hình (Alt+F)"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              aria-label="Mở bảng tuỳ chỉnh giao diện và font"
              onClick={() => {
                triggerPlayClick();
                setIsSettingsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-color)] whitespace-nowrap shrink-0"
            >
              <Palette className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              Tuỳ chỉnh
            </button>
          </div>
        </header>

        {/* Update Available Notification Banner */}
        {updateInfo?.hasUpdate && dismissedUpdateVersion !== updateInfo.latestVersion && (
          <div
            role="region"
            aria-label="Thông báo có bản cập nhật mới"
            className="mx-4 sm:mx-6 lg:mx-8 mt-4 rounded-xl border border-[var(--accent-color)] bg-[var(--accent-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <p className="text-xs text-[var(--text-primary)]">
                <strong>Có bản cập nhật mới v{updateInfo.latestVersion}!</strong> Dữ liệu bài tập, thời khoá biểu & chuỗi ngày của bạn sẽ được giữ nguyên hoàn toàn.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {updateInfo.exeAvailable && updateInfo.downloadUrl && (
                <button
                  type="button"
                  onClick={() => handleDownloadExeSafe(updateInfo.downloadUrl!, updateInfo.exeFileName)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[var(--accent-color)]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải .exe
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  triggerPlayClick();
                  setIsUpdateModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--accent-color)] bg-[var(--surface-card)] text-[var(--text-primary)]"
              >
                Cập nhật & Giữ dữ liệu
              </button>
              <button
                type="button"
                onClick={() => setDismissedUpdateVersion(updateInfo.latestVersion)}
                className="px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Để sau
              </button>
            </div>
          </div>
        )}

        {/* Non-blocking Toast */}
        {toastMessage && (
          <div
            role="status"
            className="mx-4 sm:mx-6 lg:mx-8 mt-4 rounded-xl border border-[var(--accent-color)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            {toastMessage}
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-24 max-w-[1280px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={isEco ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isEco ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: isEco ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'overview' && (
                <OverviewAndReportView
                  appName="LumenStudy"
                  profileName={workspace.settings.profileName}
                  greetingText={workspace.settings.greetingText}
                  stats={stats}
                  streakCount={workspace.progress.streakCount}
                  points={workspace.progress.points}
                  reminders={reminders}
                  notes={workspace.notes}
                  reports={workspace.reports}
                  onOpenCustomizer={() => setIsSettingsOpen(true)}
                  onAddTasksFromReport={handleAddTasksFromReport}
                  onAddNote={handleAddNote}
                  onTogglePinNote={handleTogglePinNote}
                  onDeleteNote={handleDeleteNote}
                  onNavigateTab={(t) => {
                    triggerTabTap();
                    setActiveTab(t);
                  }}
                  onPlayClick={triggerPlayClick}
                />
              )}

              {activeTab === 'planner' && (
                <PlannerView
                  tasks={workspace.tasks}
                  stats={stats}
                  dailyGoalMinutes={workspace.settings.dailyGoalMinutes ?? 120}
                  totalStudyMinutes={workspace.progress.totalStudyMinutes}
                  onAddTask={handleAddTask}
                  onUpdateStatus={handleUpdateTaskStatus}
                  onUpdateTimeSlot={handleUpdateTimeSlot}
                  onMoveTask={handleMoveTask}
                  onDeleteTask={handleDeleteTask}
                  onSmartArrange={handleSmartArrange}
                  onPlayClick={triggerPlayClick}
                />
              )}

              {activeTab === 'flashcards' && (
                <FlashcardsView
                  cards={workspace.flashcards || []}
                  onAddCard={handleAddFlashcard}
                  onToggleMastered={handleToggleFlashcardMastered}
                  onDeleteCard={handleDeleteFlashcard}
                  onFlipSound={handleFlipFlashcardSound}
                  onPlayClick={triggerPlayClick}
                />
              )}

              {activeTab === 'timetable' && (
                <ExcelTimetableView
                  rows={workspace.timetable}
                  onUpdateCell={handleUpdateTimetableCell}
                  onUpdateTimeLabel={handleUpdateTimeLabel}
                  onAddRow={handleAddTimetableRow}
                  onDeleteRow={handleDeleteTimetableRow}
                  onPlayClick={triggerPlayClick}
                />
              )}

              {activeTab === 'pomodoro' && (
                <PomodoroView
                  config={workspace.settings.pomodoroConfig}
                  phase={pomoPhase}
                  secondsLeft={secondsLeft}
                  isRunning={isPomoRunning}
                  bellStyle={workspace.settings.bellStyle}
                  soundVolume={workspace.settings.soundVolume}
                  soundEnabled={workspace.settings.soundEnabled}
                  ambientSound={activeAmbient}
                  ambientVolume={workspace.settings.ambientVolume ?? 0.45}
                  ambientLoop={workspace.settings.ambientLoop ?? true}
                  tasks={workspace.tasks}
                  activeTaskId={activeTaskId}
                  onSelectActiveTask={setActiveTaskId}
                  onToggleRun={() => {
                    triggerPlayClick();
                    setIsPomoRunning((p) => !p);
                  }}
                  onReset={() => {
                    triggerPlayClick();
                    setIsPomoRunning(false);
                    const targetMins =
                      pomoPhase === 'focus'
                        ? workspace.settings.pomodoroConfig.focusMinutes
                        : pomoPhase === 'shortBreak'
                        ? workspace.settings.pomodoroConfig.shortBreakMinutes
                        : workspace.settings.pomodoroConfig.longBreakMinutes;
                    setSecondsLeft(targetMins * 60);
                  }}
                  onSwitchPhase={(nextPhase) => {
                    setIsPomoRunning(false);
                    setPomoPhase(nextPhase);
                    const m =
                      nextPhase === 'focus'
                        ? workspace.settings.pomodoroConfig.focusMinutes
                        : nextPhase === 'shortBreak'
                        ? workspace.settings.pomodoroConfig.shortBreakMinutes
                        : workspace.settings.pomodoroConfig.longBreakMinutes;
                    setSecondsLeft(m * 60);
                  }}
                  onUpdateConfig={(nextCfg: PomodoroConfig) => {
                    updateSettings({ pomodoroConfig: nextCfg });
                    if (!isPomoRunning) {
                      const m =
                        pomoPhase === 'focus'
                          ? nextCfg.focusMinutes
                          : pomoPhase === 'shortBreak'
                          ? nextCfg.shortBreakMinutes
                          : nextCfg.longBreakMinutes;
                      setSecondsLeft(m * 60);
                    }
                  }}
                  onUpdateSound={(patch: {
                    bellStyle?: BellStyle;
                    soundVolume?: number;
                    soundEnabled?: boolean;
                    ambientSound?: AmbientSoundStyle;
                    ambientVolume?: number;
                    ambientLoop?: boolean;
                  }) => updateSettings(patch)}
                  onPlayClick={triggerPlayClick}
                />
              )}

          {activeTab === 'widget' && (
            <WidgetView
              isFloatingOpen={isWidgetOpen}
              onToggleFloating={() => setIsWidgetOpen((p) => !p)}
              widgetConfig={widgetConfig}
              onUpdateWidgetConfig={(patch) =>
                updateSettings({
                  widgetConfig: { ...widgetConfig, ...patch },
                })
              }
              secondsLeft={secondsLeft}
              isRunning={isPomoRunning}
              onToggleTimer={() => {
                triggerPlayClick();
                setIsPomoRunning((p) => !p);
              }}
              tasks={workspace.tasks}
              pinnedNote={pinnedWidgetNote}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onPlayClick={triggerPlayClick}
            />
          )}

          {activeTab === 'rewards' && (
            <StreakRewardsView
              progress={workspace.progress}
              profileName={workspace.settings.profileName}
              onCelebrateSample={() =>
                triggerCelebration('Âm nhạc và hiệu ứng chúc mừng đã sẵn sàng cho mỗi mục tiêu!')
              }
            />
          )}

          {activeTab === 'platform' && (
            <PlatformAndBackupView
              workspace={workspace}
              user={user}
              isSyncing={isSyncing}
              lastSyncedAt={lastSyncedAt}
              currentVersion={installedVersion}
              updateInfo={updateInfo}
              isCheckingUpdate={isCheckingUpdate}
              onCheckForUpdate={() => checkForUpdates(true)}
              onOpenUpdateModal={() => setIsUpdateModalOpen(true)}
              onDownloadExeSafe={handleDownloadExeSafe}
              onSignInGoogle={async () => {
                try {
                  await signInWithGoogle();
                  updateSettings({ storageMode: 'cloud' });
                  showToast('Đã kết nối tài khoản Gmail để đồng bộ thời gian thực.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Không thể đăng nhập Gmail.');
                }
              }}
              onSignOutGoogle={async () => {
                await signOutGoogle();
                updateSettings({ storageMode: 'local' });
                showToast('Đã đăng xuất Gmail và chuyển sang chế độ lưu tại máy.');
              }}
              onSyncNow={async () => {
                if (!user) return;
                setIsSyncing(true);
                try {
                  await pushFullWorkspaceToCloud(user, workspace);
                  setLastSyncedAt(
                    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                  );
                  showToast('Đã đồng bộ dữ liệu lên đám mây Gmail.');
                } finally {
                  setIsSyncing(false);
                }
              }}
              onChangeStorageMode={(mode) => updateSettings({ storageMode: mode })}
              onRestoreWorkspace={(restored) => {
                setWorkspace(restored);
                setSecondsLeft(restored.settings.pomodoroConfig.focusMinutes * 60);
              }}
              onResetWorkspace={(mode) => {
                const next =
                  mode === 'blank'
                    ? createBlankWorkspaceData(workspace.settings)
                    : createDefaultWorkspaceData();
                setIsPomoRunning(false);
                setPomoPhase('focus');
                setWorkspace(next);
                setSecondsLeft(next.settings.pomodoroConfig.focusMinutes * 60);
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
                  setHasUnsavedChanges(false);
                } catch {
                  // Ignore storage errors
                }
                showToast(
                  mode === 'blank'
                    ? 'Đã làm sạch toàn bộ dữ liệu để bạn bắt đầu test từ đầu.'
                    : 'Đã khôi phục dữ liệu mẫu mặc định.'
                );
              }}
              onPlayReward={() => triggerCelebration()}
              onPlayClick={triggerPlayClick}
            />
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Overlays & Companions */}
      <IntroSplash
        isOpen={showIntro}
        accentColor={workspace.settings.themeColor}
        taskCount={workspace.tasks.length}
        noteCount={workspace.notes.length}
        soundVolume={workspace.settings.soundVolume}
        onComplete={() => {
          setShowIntro(false);
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={workspace.settings}
        onUpdateSettings={updateSettings}
        onReplayIntro={() => {
          setIsSettingsOpen(false);
          setShowIntro(true);
        }}
        onPlayClick={triggerPlayClick}
      />

      <UpdateModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        currentVersion={installedVersion}
        updateInfo={updateInfo}
        workspace={workspace}
        isCloudSynced={Boolean(user && workspace.settings.storageMode === 'cloud')}
        onPreserveAndApplyUpdate={handlePreserveAndApplyUpdate}
        onDownloadExeSafe={handleDownloadExeSafe}
        onPlayClick={triggerPlayClick}
      />

      <FloatingWidget
        isOpen={isWidgetOpen}
        isStandaloneWidget={false}
        widgetConfig={widgetConfig}
        secondsLeft={secondsLeft}
        isRunning={isPomoRunning}
        activeTask={activeWidgetTask}
        pinnedNote={pinnedWidgetNote}
        onToggleTimer={() => {
          triggerPlayClick();
          setIsPomoRunning((p) => !p);
        }}
        onUpdateTaskStatus={handleUpdateTaskStatus}
        onCloseWidget={() => setIsWidgetOpen(false)}
      />

      <ChatbotDrawer
        userName={workspace.settings.profileName}
        contextSummary={`Hoàn thành ${stats.done}/${stats.total} bài, đang làm 50% ${stats.half} bài, chuỗi ${workspace.progress.streakCount} ngày.`}
        onPlayClick={triggerPlayClick}
      />

      <FarewellOverlay
        isOpen={isFarewellOpen}
        profileName={workspace.settings.profileName}
        doneCount={stats.done}
        halfCount={stats.half}
        streakCount={workspace.progress.streakCount}
        totalMinutes={workspace.progress.totalStudyMinutes}
        onReturn={() => {
          triggerPlayClick();
          setIsFarewellOpen(false);
        }}
      />
    </div>
  );
}
