import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { StudyWorkspaceData } from '../types/study';
import { exportWorkspaceZip } from '../utils/zipBackup';

export interface UpdateCheckInfo {
  currentClientVersion: string;
  currentServerVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  exeAvailable: boolean;
  exeFileName: string | null;
  exeSizeBytes: number;
  downloadUrl: string | null;
  releaseNotes: string;
  publishedAt: string;
}

interface UpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentVersion: string;
  updateInfo: UpdateCheckInfo | null;
  workspace: StudyWorkspaceData;
  isCloudSynced: boolean;
  onPreserveAndApplyUpdate: (targetVersion: string) => Promise<void>;
  onDownloadExeSafe: (downloadUrl: string, fileName?: string | null) => Promise<void>;
  onPlayClick: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  isOpen,
  onClose,
  currentVersion,
  updateInfo,
  workspace,
  isCloudSynced,
  onPreserveAndApplyUpdate,
  onDownloadExeSafe,
  onPlayClick,
}) => {
  const [isApplying, setIsApplying] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  if (!isOpen || !updateInfo) return null;

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes <= 0) return '';
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleBackupZipFirst = async () => {
    onPlayClick();
    await exportWorkspaceZip(workspace);
    setBackupNotice('Đã tải file sao lưu .zip an toàn trước khi bạn cài bản mới.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--surface-border)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-text)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="update-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
                {updateInfo.hasUpdate
                  ? `Có bản cập nhật mới v${updateInfo.latestVersion}`
                  : `Thông tin phiên bản v${currentVersion}`}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Đang dùng v{currentVersion} · Phát hành {updateInfo.publishedAt}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Đóng hộp thoại cập nhật"
            onClick={() => {
              onPlayClick();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Release Notes */}
        <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 space-y-1.5">
          <p className="text-xs font-semibold text-[var(--text-primary)]">Nội dung cập nhật:</p>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {updateInfo.releaseNotes}
          </p>
        </div>

        {/* User Data Preservation Guarantee */}
        <div className="rounded-xl border border-[var(--accent-color)]/40 bg-[var(--accent-soft)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <span>Dữ liệu người dùng được bảo toàn 100% khi cập nhật</span>
          </div>
          <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
              <span>
                Giữ nguyên {workspace.tasks.length} bài tập, {workspace.notes.length} ghi chú,{' '}
                {(workspace.flashcards || []).length} Flashcards & Thời khoá biểu.
              </span>
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
              <span>
                Giữ nguyên chuỗi {workspace.progress.streakCount} ngày, {workspace.progress.points} điểm thưởng & cấu hình màu/font.
              </span>
            </li>
            {isCloudSynced && (
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                <span>Tự động đẩy bản đồng bộ mới nhất lên Gmail trước khi nâng cấp.</span>
              </li>
            )}
          </ul>
        </div>

        {backupNotice && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
            {backupNotice}
          </p>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleBackupZipFirst}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
          >
            <Archive className="w-3.5 h-3.5" />
            Lưu dự phòng (.zip)
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {updateInfo.exeAvailable && updateInfo.downloadUrl && (
              <button
                type="button"
                onClick={async () => {
                  onPlayClick();
                  setIsApplying(true);
                  try {
                    await onDownloadExeSafe(updateInfo.downloadUrl!, updateInfo.exeFileName);
                    setBackupNotice(
                      `Đang tải ${updateInfo.exeFileName || 'bộ cài .exe'} — dữ liệu của bạn đã được lưu an toàn.`
                    );
                  } finally {
                    setIsApplying(false);
                  }
                }}
                disabled={isApplying}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--accent-color)] hover:opacity-95 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                Tải .exe{' '}
                {updateInfo.exeSizeBytes > 0 ? `(${formatBytes(updateInfo.exeSizeBytes)})` : ''}
              </button>
            )}

            <button
              type="button"
              disabled={isApplying}
              onClick={async () => {
                onPlayClick();
                setIsApplying(true);
                try {
                  await onPreserveAndApplyUpdate(updateInfo.latestVersion);
                  onClose();
                } finally {
                  setIsApplying(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--accent-color)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isApplying ? 'animate-spin' : ''}`} />
              Cập nhật & Giữ dữ liệu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
