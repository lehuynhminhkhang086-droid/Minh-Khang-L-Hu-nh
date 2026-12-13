import React from 'react';
import { BatteryCharging, Keyboard, Moon, Palette, Save, Sparkles, Type, X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  DarkModeSetting,
  EffectStyle,
  NAME_FONT_OPTIONS,
  THEME_SURFACE_PRESETS,
  UI_FONT_OPTIONS,
  UserProfileSettings,
} from '../types/study';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserProfileSettings;
  onUpdateSettings: (patch: Partial<UserProfileSettings>) => void;
  onReplayIntro?: () => void;
  onPlayClick: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onReplayIntro,
  onPlayClick,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-6 max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-3">
          <h2 id="settings-modal-title" className="text-lg font-semibold text-[var(--text-primary)]">
            Tuỳ chỉnh giao diện, font chữ & hệ thống
          </h2>
          <button
            type="button"
            aria-label="Đóng bảng tuỳ chỉnh"
            onClick={() => {
              onPlayClick();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Name, Greeting & Typography Pair */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Type className="w-4 h-4 text-[var(--accent-text)]" />
            Tên hiển thị, lời chào & Phông chữ Việt Hoa
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="custom-name-input" className="block text-xs text-[var(--text-secondary)] mb-1">
                Tên của bạn (hiển thị nổi bật)
              </label>
              <input
                id="custom-name-input"
                type="text"
                maxLength={60}
                value={settings.profileName}
                onChange={(e) => onUpdateSettings({ profileName: e.target.value })}
                className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="custom-greeting-input" className="block text-xs text-[var(--text-secondary)] mb-1">
                Lời chào (font thường)
              </label>
              <input
                id="custom-greeting-input"
                type="text"
                maxLength={80}
                value={settings.greetingText}
                onChange={(e) => onUpdateSettings({ greetingText: e.target.value })}
                className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="name-font-select" className="block text-xs text-[var(--text-secondary)] mb-1">
                Font chữ Tên (Font Việt Hoa đẹp)
              </label>
              <select
                id="name-font-select"
                value={settings.nameFont}
                onChange={(e) => onUpdateSettings({ nameFont: e.target.value })}
                className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {NAME_FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ui-font-select" className="block text-xs text-[var(--text-secondary)] mb-1">
                Font chữ Chào & Tên App (Font thường)
              </label>
              <select
                id="ui-font-select"
                value={settings.uiFont}
                onChange={(e) => onUpdateSettings({ uiFont: e.target.value })}
                className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {UI_FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4">
            <p className="text-xs text-[var(--text-secondary)] mb-1">Xem trước lời chào:</p>
            <p className="font-ui-body text-sm text-[var(--text-secondary)]">
              LumenStudy · {settings.greetingText}
            </p>
            <p className="font-name-display text-3xl font-bold text-[var(--text-primary)] mt-0.5">
              {settings.profileName || 'Bạn học'}
            </p>
          </div>
        </section>

        {/* Color & Surface Customization */}
        <section className="space-y-3 border-t border-[var(--surface-border)] pt-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Palette className="w-4 h-4 text-[var(--accent-text)]" />
            Đổi màu app tuỳ thích & Bảng màu Be/Trắng
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {THEME_SURFACE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onPlayClick();
                  onUpdateSettings({
                    themeSurface: preset.id,
                    themeColor: preset.accent,
                  });
                }}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                  settings.themeSurface === preset.id
                    ? 'border-[var(--accent-color)] bg-[var(--accent-soft)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)]'
                }`}
              >
                <span className="text-xs font-medium text-[var(--text-primary)]">{preset.label}</span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 rounded-full border border-neutral-300" style={{ backgroundColor: preset.bg }} />
                  <span className="w-4 h-4 rounded-full border border-neutral-300" style={{ backgroundColor: preset.accent }} />
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <label htmlFor="custom-accent-picker" className="text-xs font-medium text-[var(--text-secondary)]">
              Chọn nhanh màu nhấn:
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Chọn màu nhấn ${hex}`}
                  onClick={() => {
                    onPlayClick();
                    onUpdateSettings({ themeColor: hex });
                  }}
                  className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 ${
                    settings.themeColor.toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-offset-2 ring-[var(--accent-color)] border-transparent'
                      : 'border-black/15'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <input
              id="custom-accent-picker"
              type="color"
              value={settings.themeColor}
              onChange={(e) => onUpdateSettings({ themeColor: e.target.value })}
              className="w-8 h-8 rounded-lg border border-[var(--surface-border)] bg-transparent cursor-pointer"
            />
            <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              {settings.themeColor}
            </span>
          </div>
        </section>

        {/* Visual Effects & Daily Study Goal */}
        <section className="space-y-3 border-t border-[var(--surface-border)] pt-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent-text)]" />
            Hiệu ứng không gian giao diện & Mục tiêu ngày
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                ['gentle-aura', 'Hào quang dịu'],
                ['floating-petals', 'Hạt sáng bay'],
                ['paper-grain', 'Giấy sổ tay'],
                ['minimal', 'Tối giản thuần'],
              ] as [EffectStyle, string][]
            ).map(([eff, label]) => (
              <button
                key={eff}
                type="button"
                onClick={() => {
                  onPlayClick();
                  onUpdateSettings({ effectStyle: eff });
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  (settings.effectStyle || 'gentle-aura') === eff
                    ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 py-2.5">
            <label htmlFor="daily-goal-input" className="text-xs font-medium text-[var(--text-primary)]">
              Mục tiêu tập trung mỗi ngày (phút)
            </label>
            <input
              id="daily-goal-input"
              type="number"
              min={15}
              max={600}
              step={15}
              value={settings.dailyGoalMinutes ?? 120}
              onChange={(e) =>
                onUpdateSettings({
                  dailyGoalMinutes: Math.max(15, Math.min(600, Number(e.target.value) || 120)),
                })
              }
              className="w-24 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-2.5 py-1 text-sm tabular-nums text-[var(--text-primary)] text-right"
            />
          </div>
        </section>

        {/* Dark Mode, Auto Save & Battery Eco Mode */}
        <section className="space-y-3 border-t border-[var(--surface-border)] pt-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Moon className="w-4 h-4 text-[var(--accent-text)]" />
            Chế độ tối, Tự động lưu & Tiết kiệm pin
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['auto', 'Tự động (Tối sau 18h)'],
                ['light', 'Luôn Sáng (Be/Trắng)'],
                ['dark', 'Luôn Tối'],
              ] as [DarkModeSetting, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  onPlayClick();
                  onUpdateSettings({ darkMode: mode });
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-medium ${
                  settings.darkMode === mode
                    ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Save className="w-4 h-4 text-[var(--accent-text)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Auto Save (Tự động lưu)</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Tắt để tự bấm nút Lưu thủ công</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSave}
                onChange={(e) => onUpdateSettings({ autoSave: e.target.checked })}
                className="accent-[var(--accent-color)] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <BatteryCharging className="w-4 h-4 text-[var(--accent-text)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Tiết kiệm pin (Eco Mode)</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Giảm hiệu ứng nặng để mát máy</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.ecoMode}
                onChange={(e) => onUpdateSettings({ ecoMode: e.target.checked })}
                className="accent-[var(--accent-color)] w-4 h-4"
              />
            </label>
          </div>
        </section>

        {/* Global Shortcuts Reference */}
        <section className="space-y-2 border-t border-[var(--surface-border)] pt-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--accent-text)]" />
            Phím tắt toàn cục
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-[var(--text-secondary)]">
            <div><strong className="text-[var(--text-primary)]">Alt + P</strong> · Bật/Dừng Pomodoro</div>
            <div><strong className="text-[var(--text-primary)]">Alt + D</strong> · Đổi Sáng/Tối</div>
            <div><strong className="text-[var(--text-primary)]">Alt + F</strong> · Toàn màn hình</div>
            <div><strong className="text-[var(--text-primary)]">Alt + W</strong> · Bật/Tắt Widget</div>
            <div><strong className="text-[var(--text-primary)]">Alt + Q</strong> · Tắt App (Chào tạm biệt)</div>
            <div><strong className="text-[var(--text-primary)]">Alt + /</strong> · Mở Tuỳ chỉnh</div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {onReplayIntro ? (
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onReplayIntro();
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
            >
              Xem lại Video Intro
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl text-sm font-medium text-white bg-[var(--accent-color)]"
          >
            Hoàn tất
          </button>
        </div>
      </div>
    </div>
  );
};
