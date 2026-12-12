import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Archive,
  Cloud,
  Download,
  HardDrive,
  Laptop,
  LogOut,
  Monitor,
  RefreshCw,
  Smartphone,
  Upload,
} from 'lucide-react';
import { StorageMode, StudyWorkspaceData } from '../types/study';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { exportWorkspaceZip, importWorkspaceZip } from '../utils/zipBackup';

interface PlatformAndBackupViewProps {
  workspace: StudyWorkspaceData;
  user: User | null;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onChangeStorageMode: (mode: StorageMode) => void;
  onRestoreWorkspace: (data: StudyWorkspaceData) => void;
  onOpenWidget: () => void;
  onPlayReward: () => void;
  onPlayClick: () => void;
}

export const PlatformAndBackupView: React.FC<PlatformAndBackupViewProps> = ({
  workspace,
  user,
  isSyncing,
  lastSyncedAt,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  onChangeStorageMode,
  onRestoreWorkspace,
  onOpenWidget,
  onPlayReward,
  onPlayClick,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [zipStatus, setZipStatus] = useState<string | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportZip = async () => {
    onPlayClick();
    setZipError(null);
    try {
      await exportWorkspaceZip(workspace);
      setZipStatus('Đã đóng gói và tải xuống file sao lưu .zip đầy đủ.');
      onPlayReward();
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'Không thể tạo file ZIP.');
    }
  };

  const handleImportZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setZipError(null);
    setZipStatus(null);
    try {
      const restored = await importWorkspaceZip(file);
      onRestoreWorkspace(restored);
      onPlayReward();
      setZipStatus(
        `Đã khôi phục thành công dữ liệu từ "${file.name}" (${restored.tasks.length} bài tập, ${restored.timetable.length} hàng TKB).`
      );
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'File ZIP không hợp lệ.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadDesktopLauncher = (platform: 'windows' | 'linux' | 'mac') => {
    onPlayClick();
    const url = window.location.origin;
    if (platform === 'windows') {
      const batContent = `@echo off\r\nREM LumenStudy Windows Desktop & Taskbar App Launcher\r\nstart "" msedge --app="${url}"\r\nif errorlevel 1 start "" chrome --app="${url}"\r\n`;
      const blob = new Blob([batContent], { type: 'text/plain;charset=utf-8' });
      const dl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dl;
      a.download = 'LumenStudy-Windows-App.bat';
      a.click();
      URL.revokeObjectURL(dl);
      setZipStatus('Đã tải bộ khởi chạy Windows App (.bat). Bạn có thể chạy hoặc ghim vào Taskbar.');
    } else if (platform === 'linux') {
      const desktopContent = `[Desktop Entry]\nName=LumenStudy\nComment=Khong gian hoc tap toi gian\nExec=xdg-open ${url}\nTerminal=false\nType=Application\nCategories=Education;\n`;
      const blob = new Blob([desktopContent], { type: 'text/plain;charset=utf-8' });
      const dl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dl;
      a.download = 'LumenStudy.desktop';
      a.click();
      URL.revokeObjectURL(dl);
      setZipStatus('Đã tải bộ khởi chạy Linux (.desktop).');
    } else {
      const commandContent = `#!/bin/bash\nopen -a "Google Chrome" --args --app="${url}" || open "${url}"\n`;
      const blob = new Blob([commandContent], { type: 'text/plain;charset=utf-8' });
      const dl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dl;
      a.download = 'LumenStudy-Mac.command';
      a.click();
      URL.revokeObjectURL(dl);
      setZipStatus('Đã tải bộ khởi chạy macOS (.command).');
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: 2 Storage Modes + Gmail Real-time Sync */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2 Cách lưu trữ dữ liệu & Đồng bộ Gmail thời gian thực
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Dữ liệu luôn được lưu sẵn trên máy bạn để hoạt động mượt mà khi mất mạng. Chọn thêm cách lưu trữ hoặc sao lưu bên dưới.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Mode 1: ZIP Backup & Restore */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Archive className="w-5 h-5 text-[var(--accent-text)] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Cách 1 · Lưu & Khôi phục bằng file .ZIP
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  Đóng gói toàn bộ bài tập, thời khoá biểu, ghi chú, chuỗi ngày và giao diện thành 1 file .zip. Nếu mất dữ liệu, chỉ cần thả lại file .zip là chạy bình thường ngay.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportZip}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95"
              >
                <Download className="w-3.5 h-3.5" />
                Tải sao lưu (.zip)
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".zip"
                aria-label="Chọn file sao lưu .zip để khôi phục"
                onChange={handleImportZip}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
              >
                <Upload className="w-3.5 h-3.5" />
                Bỏ file .zip vào để khôi phục
              </button>
            </div>
          </div>

          {/* Mode 2: Local Only vs Gmail Cloud Sync */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <HardDrive className="w-5 h-5 text-[var(--accent-text)] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Cách 2 · Lưu tại máy tôi (Local) hoặc Đồng bộ Gmail
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  Chế độ <strong>Lưu tại máy</strong> chỉ giữ dữ liệu trên trình duyệt này (xoá trình duyệt là mất). Đăng nhập Gmail để đồng bộ thời gian thực qua iOS, Android, Win, Linux, Mac.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onChangeStorageMode('local');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  workspace.settings.storageMode === 'local'
                    ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                }`}
              >
                Chỉ lưu tại máy tôi
              </button>

              {user ? (
                <>
                  <button
                    type="button"
                    onClick={onSyncNow}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)] disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Đang đồng bộ...' : `Đồng bộ (${user.email})`}
                  </button>
                  <button
                    type="button"
                    onClick={onSignOutGoogle}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-secondary)]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Đăng xuất
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  Đăng nhập Gmail để đồng bộ
                </button>
              )}
            </div>

            {user && (
              <p className="text-[11px] text-[var(--text-secondary)]">
                Đang đồng bộ thời gian thực với tài khoản {user.email}
                {lastSyncedAt ? ` · Cập nhật lúc ${lastSyncedAt}` : ''}.
              </p>
            )}
          </div>
        </div>

        {zipStatus && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            {zipStatus}
          </div>
        )}
        {zipError && (
          <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs text-red-800 dark:text-red-200">
            {zipError}
          </div>
        )}
      </section>

      {/* Section 2: Cross-Platform Installers + Taskbar / Home Screen Widget */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Cài đặt đa nền tảng & Widget Màn hình chính / Taskbar
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Chạy mượt như ứng dụng gốc trên Windows, Android, iOS, macOS và Linux; hỗ trợ Widget thu gọn trên màn hình và thanh Taskbar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onOpenWidget();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Monitor className="w-4 h-4" />
            Bật Widget Thu Gọn / Taskbar
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Windows */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Monitor className="w-4 h-4 text-[var(--accent-text)]" />
                Windows & Taskbar
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Cài thành app cửa sổ riêng (Edge/Chrome) để ghim trực tiếp lên thanh Taskbar và dùng Widget gọn.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={install}
                  className="w-full py-2 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)]"
                >
                  Cài đặt ngay lên máy
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDownloadDesktopLauncher('windows')}
                className="w-full py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)]"
              >
                Tải bộ chạy Windows (.bat)
              </button>
            </div>
          </div>

          {/* Android */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Smartphone className="w-4 h-4 text-[var(--accent-text)]" />
                Android
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Cài đặt PWA trực tiếp từ Chrome lên màn hình chính Android, chạy toàn màn hình không thanh địa chỉ.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                if (isInstallable) {
                  install();
                } else {
                  setZipStatus('Trên Android Chrome: mở menu ⋮ -> chọn "Cài đặt ứng dụng" / "Thêm vào màn hình chính".');
                }
              }}
              className="w-full py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)]"
            >
              {isInstalled ? 'Đã cài trên thiết bị' : 'Cài trên Android'}
            </button>
          </div>

          {/* iOS */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Smartphone className="w-4 h-4 text-[var(--accent-text)]" />
                iOS (iPhone / iPad)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Thêm vào Màn hình chính qua Safari để sử dụng mượt mà với biểu tượng riêng và đồng bộ Gmail.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setShowIOSGuide((p) => !p);
              }}
              className="w-full py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)]"
            >
              {isIOS ? 'Hướng dẫn cài đặt iOS' : 'Xem cách cài trên iPhone'}
            </button>
          </div>

          {/* Mac & Linux */}
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Laptop className="w-4 h-4 text-[var(--accent-text)]" />
                macOS & Linux
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Tải tệp khởi chạy độc lập cho Dock (macOS) hoặc Application Launcher (Linux).
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadDesktopLauncher('mac')}
                className="flex-1 py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)]"
              >
                macOS
              </button>
              <button
                type="button"
                onClick={() => handleDownloadDesktopLauncher('linux')}
                className="flex-1 py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)]"
              >
                Linux
              </button>
            </div>
          </div>
        </div>

        {showIOSGuide && (
          <div className="rounded-xl border border-[var(--accent-color)] bg-[var(--accent-soft)] p-4 text-xs text-[var(--text-primary)] space-y-1">
            <p className="font-semibold">Cách cài LumenStudy lên màn hình chính iPhone / iPad:</p>
            <p>1. Mở trang này bằng trình duyệt <strong>Safari</strong>.</p>
            <p>2. Nhấn nút <strong>Chia sẻ (Share)</strong> ở thanh dưới cùng.</p>
            <p>3. Chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong> → Nhấn <strong>Thêm</strong>.</p>
          </div>
        )}
      </section>
    </div>
  );
};
