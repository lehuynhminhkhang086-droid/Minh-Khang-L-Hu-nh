import JSZip from 'jszip';
import { StudyWorkspaceData } from '../types/study';
import { exportTimetableToCsv, validateBackupPayload } from './studyLogic';

export async function exportWorkspaceZip(data: StudyWorkspaceData): Promise<void> {
  const zip = new JSZip();
  const dateTag = new Date().toISOString().slice(0, 10);

  zip.file('data.json', JSON.stringify(data, null, 2));
  zip.file('timetable.csv', '\uFEFF' + exportTimetableToCsv(data.timetable));

  const notesMd = data.notes
    .map((n) => `# ${n.title || 'Ghi chú'}\n\n${n.content}\n`)
    .join('\n---\n\n');
  zip.file('notes.md', notesMd || 'Chưa có ghi chú.');

  zip.file(
    'README.txt',
    `LumenStudy Backup (${dateTag})\n` +
      `Người dùng: ${data.settings.profileName}\n` +
      `Số bài tập: ${data.tasks.length}\n` +
      `Chuỗi ngày: ${data.progress.streakCount}\n` +
      `\nĐể khôi phục: Mở LumenStudy -> Sao lưu & Đồng bộ -> Chọn "Bỏ file .zip vào để khôi phục" và tải file này lên.`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `lumenstudy-backup-${dateTag}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function importWorkspaceZip(file: File): Promise<StudyWorkspaceData> {
  const zip = await JSZip.loadAsync(file);
  const dataEntry = zip.file('data.json');
  if (!dataEntry) {
    throw new Error('Không tìm thấy file data.json bên trong gói sao lưu .zip.');
  }
  const content = await dataEntry.async('string');
  const parsed = JSON.parse(content);
  return validateBackupPayload(parsed);
}
