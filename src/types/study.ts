export type TaskStatus = 'todo' | 'half' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';
export type DarkModeSetting = 'auto' | 'light' | 'dark';
export type BellStyle =
  | 'soft-chime'
  | 'wooden-marimba'
  | 'singing-bowl'
  | 'raindrop'
  | 'wind-chime'
  | 'celesta';
export type AmbientSoundStyle = 'none' | 'paper-walls' | 'soft-rain' | 'warm-lofi' | 'forest-breeze';
export type EffectStyle = 'gentle-aura' | 'floating-petals' | 'paper-grain' | 'minimal';
export type StorageMode = 'local' | 'cloud';

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  subject: string;
  mastered: boolean;
  createdAt: string;
}

export interface PomodoroConfig {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  notes: string;
  estimatedMinutes: number;
  scheduledTime: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface QuickNote {
  id: string;
  title: string;
  content: string;
  color: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface TimetableCell {
  subject: string;
  room: string;
  color: string;
}

export interface TimetableRow {
  id: string;
  rowIndex: number;
  timeLabel: string;
  cells: Record<DayKey, TimetableCell>;
  createdAt: string;
  updatedAt: string;
}

export interface StudyReport {
  id: string;
  rawText: string;
  summary: string;
  keyReminders?: string[];
  createdAt: string;
}

export interface WidgetConfig {
  showTimer: boolean;
  showNextTask: boolean;
  showPinnedNote: boolean;
  compactMode: boolean;
}

export interface UserProfileSettings {
  profileName: string;
  greetingText: string;
  nameFont: string;
  uiFont: string;
  themeColor: string;
  themeSurface: string;
  darkMode: DarkModeSetting;
  effectStyle?: EffectStyle;
  autoSave: boolean;
  ecoMode: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  bellStyle: BellStyle;
  ambientSound?: AmbientSoundStyle;
  ambientVolume?: number;
  ambientLoop?: boolean;
  dailyGoalMinutes?: number;
  storageMode: StorageMode;
  pomodoroConfig: PomodoroConfig;
  widgetConfig?: WidgetConfig;
}

export interface ProgressStats {
  streakCount: number;
  longestStreak: number;
  lastStudyDate: string;
  totalStudyMinutes: number;
  pomodoroCount: number;
  points: number;
  unlockedAchievements: string[];
}

export interface StudyWorkspaceData {
  version: number;
  settings: UserProfileSettings;
  progress: ProgressStats;
  tasks: StudyTask[];
  notes: QuickNote[];
  timetable: TimetableRow[];
  reports: StudyReport[];
  flashcards?: FlashcardItem[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  points: number;
  badgeText: string;
}

export const NAME_FONT_OPTIONS = [
  { id: 'Playfair Display', label: 'Playfair Display (Việt Hoa Cổ Điển)', sample: 'Minh Khang' },
  { id: 'Cormorant Garamond', label: 'Cormorant Garamond (Thanh Lịch)', sample: 'Minh Khang' },
  { id: 'Dancing Script', label: 'Dancing Script (Thư Pháp Mềm)', sample: 'Minh Khang' },
  { id: 'Great Vibes', label: 'Great Vibes (Hoa Mỹ Nghệ Thuật)', sample: 'Minh Khang' },
  { id: 'Lora', label: 'Lora (Văn Học Việt)', sample: 'Minh Khang' },
  { id: 'Patrick Hand', label: 'Patrick Hand (Viết Tay Ấm Áp)', sample: 'Minh Khang' },
];

export const UI_FONT_OPTIONS = [
  { id: 'Be Vietnam Pro', label: 'Be Vietnam Pro (Chuẩn Việt Hiện Đại)' },
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Tối Giản)' },
  { id: 'Manrope', label: 'Manrope (Gọn Gàng)' },
  { id: 'DM Sans', label: 'DM Sans (Mềm Mại)' },
];

export const THEME_SURFACE_PRESETS = [
  { id: 'warm-linen', label: 'Be Kem & Trắng Sứ', bg: '#F6F2EA', card: '#FFFFFF', border: '#E4DDD1', accent: '#2F5D50' },
  { id: 'ivory-slate', label: 'Trắng Ngà & Xanh Chàm', bg: '#F7F6F2', card: '#FFFFFF', border: '#E2E4E9', accent: '#2C4A6E' },
  { id: 'sand-espresso', label: 'Cát Ấm & Nâu Espresso', bg: '#F4EDE2', card: '#FFFDF9', border: '#E2D6C5', accent: '#6E473B' },
  { id: 'oat-plum', label: 'Yến Mạch & Mận Trầm', bg: '#F6F1F3', card: '#FFFFFF', border: '#E5DCE0', accent: '#6B3E5B' },
  { id: 'sage-botanical', label: 'Lá Bạch Đàn & Rêu Dịu', bg: '#F1F5F2', card: '#FFFFFF', border: '#DCE5DF', accent: '#2D6A4F' },
  { id: 'blush-clay', label: 'Anh Đào Nhạt & Gốm Ấm', bg: '#FAF3F3', card: '#FFFFFF', border: '#EAD9DA', accent: '#A44A54' },
  { id: 'honey-cream', label: 'Nắng Mai & Hổ Phách', bg: '#FBF6EC', card: '#FFFDF9', border: '#EAE0CC', accent: '#B4691E' },
  { id: 'mist-sky', label: 'Sương Lam & Than Chì', bg: '#F2F5F8', card: '#FFFFFF', border: '#DDE4EC', accent: '#3B5B84' },
];

export const ACCENT_SWATCHES = [
  '#2F5D50',
  '#2D6A4F',
  '#2C4A6E',
  '#3B5B84',
  '#6E473B',
  '#B4691E',
  '#A44A54',
  '#6B3E5B',
  '#4F46E5',
  '#0F766E',
];

export const TIMETABLE_CELL_COLORS = [
  { id: 'none', label: 'Trắng', hex: 'transparent' },
  { id: 'beige', label: 'Be ấm', hex: '#F3ECE0' },
  { id: 'sage', label: 'Xanh lá dịu', hex: '#E5EFEA' },
  { id: 'sky', label: 'Xanh trời nhạt', hex: '#E6EEF6' },
  { id: 'amber', label: 'Vàng mật ong', hex: '#F7EEDB' },
  { id: 'rose', label: 'Hồng phấn nhạt', hex: '#F6E8EA' },
];

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  {
    id: 'first-step',
    title: 'Khởi đầu nhẹ nhàng',
    description: 'Hoàn thành bài tập hoặc nhiệm vụ đầu tiên 100%.',
    points: 20,
    badgeText: 'Khởi đầu',
  },
  {
    id: 'half-way-hero',
    title: 'Tiến bước vững vàng',
    description: 'Đạt mốc 50% hoặc 100% cho ít nhất 3 bài học.',
    points: 30,
    badgeText: 'Nỗ lực',
  },
  {
    id: 'streak-3',
    title: 'Chuỗi 3 ngày bền bỉ',
    description: 'Duy trì thói quen học tập liên tục 3 ngày.',
    points: 50,
    badgeText: '3 Ngày',
  },
  {
    id: 'streak-7',
    title: 'Tuần lễ vàng',
    description: 'Giữ vững chuỗi học tập 7 ngày liên tiếp.',
    points: 120,
    badgeText: '7 Ngày',
  },
  {
    id: 'pomo-5',
    title: 'Tâm trí tĩnh lặng',
    description: 'Hoàn tất 5 phiên tập trung Pomodoro.',
    points: 60,
    badgeText: '5 Phiên',
  },
  {
    id: 'task-10',
    title: 'Người chinh phục mục tiêu',
    description: 'Hoàn thành trọn vẹn 10 nhiệm vụ học tập.',
    points: 150,
    badgeText: '10 Bài',
  },
  {
    id: 'note-keeper',
    title: 'Sổ tay ngăn nắp',
    description: 'Lưu ít nhất 3 ghi chú nhanh trong sổ học tập.',
    points: 25,
    badgeText: 'Ghi chú',
  },
];

export const DAY_COLUMNS: { key: DayKey; label: string; short: string }[] = [
  { key: 'mon', label: 'Thứ 2', short: 'T2' },
  { key: 'tue', label: 'Thứ 3', short: 'T3' },
  { key: 'wed', label: 'Thứ 4', short: 'T4' },
  { key: 'thu', label: 'Thứ 5', short: 'T5' },
  { key: 'fri', label: 'Thứ 6', short: 'T6' },
  { key: 'sat', label: 'Thứ 7', short: 'T7' },
  { key: 'sun', label: 'Chủ Nhật', short: 'CN' },
];

export function createEmptyCell(): TimetableCell {
  return { subject: '', room: '', color: 'none' };
}

export function createDefaultWorkspaceData(): StudyWorkspaceData {
  const now = new Date().toISOString();
  const todayStr = now.slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return {
    version: 1,
    settings: {
      profileName: 'Minh Khang',
      greetingText: 'Chúc một ngày học tập nhẹ nhàng,',
      nameFont: 'Playfair Display',
      uiFont: 'Be Vietnam Pro',
      themeColor: '#2F5D50',
      themeSurface: 'warm-linen',
      darkMode: 'auto',
      effectStyle: 'gentle-aura',
      autoSave: true,
      ecoMode: false,
      soundEnabled: true,
      soundVolume: 0.45,
      bellStyle: 'soft-chime',
      ambientSound: 'paper-walls',
      ambientVolume: 0.45,
      ambientLoop: true,
      dailyGoalMinutes: 120,
      storageMode: 'local',
      pomodoroConfig: {
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
      },
      widgetConfig: {
        showTimer: true,
        showNextTask: true,
        showPinnedNote: true,
        compactMode: false,
      },
    },
    progress: {
      streakCount: 3,
      longestStreak: 5,
      lastStudyDate: todayStr,
      totalStudyMinutes: 135,
      pomodoroCount: 3,
      points: 85,
      unlockedAchievements: ['first-step', 'streak-3'],
    },
    tasks: [
      {
        id: 'task-seed-1',
        title: 'Giải 5 bài tập Tích phân từng phần',
        subject: 'Toán Giải tích',
        notes: 'Xem lại công thức đạo hàm trước khi làm bài 4 và 5.',
        estimatedMinutes: 45,
        scheduledTime: '19:00 - 19:45',
        dueDate: todayStr,
        priority: 'high',
        status: 'half',
        orderIndex: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-seed-2',
        title: 'Tóm tắt ngữ pháp Unit 6 & 20 từ vựng mới',
        subject: 'Tiếng Anh',
        notes: 'Đọc to phần ví dụ và ghi âm lại phát âm.',
        estimatedMinutes: 30,
        scheduledTime: '20:00 - 20:30',
        dueDate: todayStr,
        priority: 'medium',
        status: 'todo',
        orderIndex: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-seed-3',
        title: 'Phân tích dàn ý bài nghị luận văn học',
        subject: 'Ngữ Văn',
        notes: 'Hoàn thiện mở bài và 2 luận điểm chính.',
        estimatedMinutes: 40,
        scheduledTime: '20:45 - 21:25',
        dueDate: tomorrow,
        priority: 'medium',
        status: 'done',
        orderIndex: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'task-seed-4',
        title: 'Ôn tập định luật bảo toàn cơ năng',
        subject: 'Vật Lý',
        notes: 'Làm trắc nghiệm 15 câu chương Động lực học.',
        estimatedMinutes: 35,
        scheduledTime: '07:30 - 08:05',
        dueDate: tomorrow,
        priority: 'low',
        status: 'todo',
        orderIndex: 3,
        createdAt: now,
        updatedAt: now,
      },
    ],
    notes: [
      {
        id: 'note-seed-1',
        title: 'Công thức tích phân cần nhớ',
        content: '∫ u dv = uv - ∫ v du. Ưu tiên đặt u theo thứ tự: Nhất lô, nhì đa, tam lượng, tứ mũ.',
        color: '#F3ECE0',
        pinned: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'note-seed-2',
        title: 'Nhắc nhở nộp bài nhóm thứ 6',
        content: 'Gửi slide phần mở đầu cho nhóm trưởng trước 20h thứ Năm.',
        color: '#E5EFEA',
        pinned: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
    timetable: [
      {
        id: 'slot-1',
        rowIndex: 0,
        timeLabel: 'Tiết 1-2 (07:30)',
        cells: {
          mon: { subject: 'Toán Giải tích', room: 'P.201', color: 'beige' },
          tue: { subject: 'Tiếng Anh', room: 'P.105', color: 'sage' },
          wed: { subject: 'Vật Lý', room: 'Lab 2', color: 'sky' },
          thu: { subject: 'Toán Hình học', room: 'P.201', color: 'beige' },
          fri: { subject: 'Ngữ Văn', room: 'P.304', color: 'amber' },
          sat: { subject: 'Ôn tập tuần', room: 'Ở nhà', color: 'none' },
          sun: createEmptyCell(),
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'slot-2',
        rowIndex: 1,
        timeLabel: 'Tiết 3-4 (09:30)',
        cells: {
          mon: { subject: 'Ngữ Văn', room: 'P.304', color: 'amber' },
          tue: { subject: 'Hoá Học', room: 'Lab 1', color: 'rose' },
          wed: { subject: 'Toán Giải tích', room: 'P.201', color: 'beige' },
          thu: { subject: 'Tin Học', room: 'PM.02', color: 'sky' },
          fri: { subject: 'Tiếng Anh', room: 'P.105', color: 'sage' },
          sat: { subject: 'Làm đề thử', room: 'Ở nhà', color: 'sage' },
          sun: createEmptyCell(),
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'slot-3',
        rowIndex: 2,
        timeLabel: 'Chiều (14:00)',
        cells: {
          mon: { subject: 'Tự học thư viện', room: 'Thư viện', color: 'none' },
          tue: { subject: 'CLB Tiếng Anh', room: 'Hội trường', color: 'sage' },
          wed: createEmptyCell(),
          thu: { subject: 'Vật Lý nâng cao', room: 'P.204', color: 'sky' },
          fri: createEmptyCell(),
          sat: createEmptyCell(),
          sun: { subject: 'Lập kế hoạch tuần', room: 'Góc học tập', color: 'beige' },
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'slot-4',
        rowIndex: 3,
        timeLabel: 'Tối (19:30)',
        cells: {
          mon: { subject: 'Pomodoro Toán', room: 'Bàn học', color: 'beige' },
          tue: { subject: 'Từ vựng Anh', room: 'Bàn học', color: 'sage' },
          wed: { subject: 'Bài tập Lý', room: 'Bàn học', color: 'sky' },
          thu: { subject: 'Soạn Văn', room: 'Bàn học', color: 'amber' },
          fri: { subject: 'Tổng kết báo bài', room: 'Bàn học', color: 'none' },
          sat: createEmptyCell(),
          sun: { subject: 'Đọc sách nhẹ', room: 'Bàn học', color: 'rose' },
        },
        createdAt: now,
        updatedAt: now,
      },
    ],
    reports: [],
    flashcards: [
      {
        id: 'fc-seed-1',
        front: 'Công thức tích phân từng phần (Integration by parts)?',
        back: '∫ u dv = u·v − ∫ v du\nThứ tự ưu tiên đặt u: Nhất lô, nhì đa, tam lượng, tứ mũ.',
        subject: 'Toán Giải tích',
        mastered: false,
        createdAt: now,
      },
      {
        id: 'fc-seed-2',
        front: 'Cấu trúc câu điều kiện loại 3 trong Tiếng Anh?',
        back: 'If + S + had + V3/ed, S + would/could + have + V3/ed\n(Diễn tả giả định trái với quá khứ).',
        subject: 'Tiếng Anh',
        mastered: true,
        createdAt: now,
      },
      {
        id: 'fc-seed-3',
        front: 'Định luật bảo toàn cơ năng phát biểu thế nào?',
        back: 'Khi vật chỉ chịu tác dụng của lực thế (trọng lực, lực đàn hồi), cơ năng W = Wđ + Wt là một đại lượng bảo toàn.',
        subject: 'Vật Lý',
        mastered: false,
        createdAt: now,
      },
    ],
  };
}

export function createBlankWorkspaceData(
  keepSettings?: UserProfileSettings
): StudyWorkspaceData {
  const defaults = createDefaultWorkspaceData();
  const now = new Date().toISOString();
  const baseRowId = `slot-${Date.now()}`;
  return {
    version: 1,
    settings: keepSettings ? { ...defaults.settings, ...keepSettings } : defaults.settings,
    progress: {
      streakCount: 0,
      longestStreak: 0,
      lastStudyDate: '',
      totalStudyMinutes: 0,
      pomodoroCount: 0,
      points: 0,
      unlockedAchievements: [],
    },
    tasks: [],
    notes: [],
    timetable: [
      {
        id: baseRowId,
        rowIndex: 0,
        timeLabel: 'Tiết 1-2 (07:30)',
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
    reports: [],
    flashcards: [],
  };
}
