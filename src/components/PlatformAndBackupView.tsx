import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Archive,
  Cloud,
  Download,
  HardDrive,
  LogOut,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { StorageMode, StudyWorkspaceData } from '../types/study';
import { exportWorkspaceZip, importWorkspaceZip } from '../utils/zipBackup';
import { UpdateCheckInfo } from './UpdateModal';

interface PlatformAndBackupViewProps {
  workspace: StudyWorkspaceData;
  user: User | null;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  currentVersion: string;
  updateInfo: UpdateCheckInfo | null;
  isCheckingUpdate: boolean;
  onCheckForUpdate: () => Promise<void>;
  onOpenUpdateModal: () => void;
  onDownloadExeSafe: (downloadUrl: string, fileName?: string | null) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onChangeStorageMode: (mode: StorageMode) => void;
  onRestoreWorkspace: (data: StudyWorkspaceData) => void;
  onResetWorkspace: (mode: 'default' | 'blank') => void;
  onPlayReward: () => void;
  onPlayClick: () => void;
}

export const PlatformAndBackupView: React.FC<PlatformAndBackupViewProps> = ({
  workspace,
  user,
  isSyncing,
  lastSyncedAt,
  currentVersion,
  updateInfo,
  isCheckingUpdate,
  onCheckForUpdate,
  onOpenUpdateModal,
  onDownloadExeSafe,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  onChangeStorageMode,
  onRestoreWorkspace,
  onResetWorkspace,
  onPlayReward,
  onPlayClick,
}) => {
  const [zipStatus, setZipStatus] = useState<string | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);
  const [confirmResetMode, setConfirmResetMode] = useState<'default' | 'blank' | null>(null);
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

  return (
    <div className="space-y-6">
      {/* 2 Storage Modes + Gmail Real-time Sync */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2 Cách lưu trữ dữ liệu & Đồng bộ Gmail thời gian thực
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Chọn lưu trực tiếp trên thiết bị (kèm sao lưu file .zip) hoặc đăng nhập Gmail để đồng bộ thời gian thực.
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
                  Chế độ <strong>Lưu tại máy</strong> chỉ giữ dữ liệu trên thiết bị này (xoá dữ liệu trình duyệt là mất). Đăng nhập Gmail để đồng bộ thời gian thực trên mọi thiết bị.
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

      {/* Docker .exe Update & Data Preservation */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Cập nhật ứng dụng & Bộ cài .exe qua Docker
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Phiên bản hiện tại: <strong className="text-[var(--text-primary)]">v{currentVersion}</strong> · Tự động giữ lại toàn bộ dữ liệu người dùng khi cập nhật.
            </p>
          </div>

          <button
            type="button"
            disabled={isCheckingUpdate}
            onClick={() => {
              onPlayClick();
              onCheckForUpdate();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
            {isCheckingUpdate ? 'Đang kiểm tra...' : 'Kiểm tra cập nhật'}
          </button>
        </div>

        {updateInfo && (
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {updateInfo.hasUpdate
                  ? `Đã có phiên bản mới v${updateInfo.latestVersion} (cập nhật an toàn)`
                  : `Bạn đang ở phiên bản mới nhất (v${updateInfo.latestVersion})`}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {updateInfo.exeAvailable
                  ? `Tệp cài đặt sẵn sàng: ${updateInfo.exeFileName || 'LumenStudy-Setup.exe'}${
                      updateInfo.exeSizeBytes > 0
                        ? ` (${(updateInfo.exeSizeBytes / (1024 * 1024)).toFixed(1)} MB)`
                        : ''
                    }`
                  : 'Chưa thấy file .exe trong ./releases. Chạy "docker compose --profile build-exe run --rm --build exe-builder" (hoặc "npm run build:exe") để tạo bộ cài .exe.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {updateInfo.exeAvailable && updateInfo.downloadUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onDownloadExeSafe(updateInfo.downloadUrl!, updateInfo.exeFileName);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--accent-color)] hover:opacity-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải bộ cài .exe
                </button>
              )}
              {updateInfo.hasUpdate && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onOpenUpdateModal();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                >
                  Xem thông báo cập nhật
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Clean / Reset App Data for Testing */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Làm mới ứng dụng (Clean App)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Đặt lại dữ liệu về trạng thái sạch ban đầu để kiểm tra lại toàn bộ tính năng từ đầu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setConfirmResetMode('blank');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-red-400"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
            Xoá trắng dữ liệu để test từ đầu
          </button>

          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setConfirmResetMode('default');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--accent-text)]" />
            Khôi phục dữ liệu mẫu mặc định
          </button>
        </div>

        {confirmResetMode && (
          <div className="rounded-xl border border-[var(--accent-color)] bg-[var(--accent-soft)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-primary)]">
              {confirmResetMode === 'blank'
                ? 'Xác nhận xoá toàn bộ bài tập, ghi chú, chuỗi ngày và báo bài hiện tại để bắt đầu lại trắng hoàn toàn?'
                : 'Xác nhận đưa toàn bộ ứng dụng về dữ liệu mẫu sạch ban đầu?'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetMode(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-secondary)]"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onResetWorkspace(confirmResetMode);
                  setConfirmResetMode(null);
                  setZipStatus(
                    confirmResetMode === 'blank'
                      ? 'Đã làm sạch toàn bộ dữ liệu học tập.'
                      : 'Đã khôi phục dữ liệu mẫu sạch ban đầu.'
                  );
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)]"
              >
                Xác nhận làm mới
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
