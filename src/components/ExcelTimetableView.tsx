import React, { useState } from 'react';
import { Download, Plus, Table2, Trash2 } from 'lucide-react';
import {
  DAY_COLUMNS,
  DayKey,
  TIMETABLE_CELL_COLORS,
  TimetableCell,
  TimetableRow,
} from '../types/study';
import { exportTimetableToCsv } from '../utils/studyLogic';

interface ExcelTimetableViewProps {
  rows: TimetableRow[];
  onUpdateCell: (rowId: string, day: DayKey, cell: TimetableCell) => void;
  onUpdateTimeLabel: (rowId: string, label: string) => void;
  onAddRow: () => void;
  onDeleteRow: (rowId: string) => void;
  onPlayClick: () => void;
}

export const ExcelTimetableView: React.FC<ExcelTimetableViewProps> = ({
  rows,
  onUpdateCell,
  onUpdateTimeLabel,
  onAddRow,
  onDeleteRow,
  onPlayClick,
}) => {
  const [editingCell, setEditingCell] = useState<{ rowId: string; day: DayKey } | null>(null);
  const [draftSubject, setDraftSubject] = useState('');
  const [draftRoom, setDraftRoom] = useState('');
  const [draftColor, setDraftColor] = useState('none');

  const startEdit = (row: TimetableRow, day: DayKey) => {
    onPlayClick();
    const cell = row.cells[day] || { subject: '', room: '', color: 'none' };
    setEditingCell({ rowId: row.id, day });
    setDraftSubject(cell.subject);
    setDraftRoom(cell.room);
    setDraftColor(cell.color || 'none');
  };

  const commitEdit = () => {
    if (!editingCell) return;
    onUpdateCell(editingCell.rowId, editingCell.day, {
      subject: draftSubject.trim(),
      room: draftRoom.trim(),
      color: draftColor,
    });
    setEditingCell(null);
  };

  const handleExportCsv = () => {
    onPlayClick();
    const csv = '\uFEFF' + exportTimetableToCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thoi-khoa-bieu-lumenstudy.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getCellHex = (colorId: string) => {
    const found = TIMETABLE_CELL_COLORS.find((c) => c.id === colorId);
    return found ? found.hex : 'transparent';
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Table2 className="w-5 h-5 text-[var(--accent-text)]" />
              Thời khoá biểu tuỳ chỉnh dạng bảng Excel
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Nhấp trực tiếp vào từng ô để sửa môn học, phòng học và tô màu ô theo ý muốn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất file Excel (.csv)
            </button>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onAddRow();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm hàng tiết học
            </button>
          </div>
        </div>

        {/* Excel-style Grid */}
        <div className="overflow-x-auto rounded-xl border border-[var(--surface-border)]">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--surface-muted)] text-[var(--text-secondary)] text-xs font-semibold">
                <th className="w-44 px-3 py-2.5 text-left border-b border-r border-[var(--surface-border)]">
                  Khung giờ / Tiết
                </th>
                {DAY_COLUMNS.map((day) => (
                  <th
                    key={day.key}
                    className="px-3 py-2.5 text-left border-b border-r last:border-r-0 border-[var(--surface-border)]"
                  >
                    {day.label}
                  </th>
                ))}
                <th className="w-12 px-2 py-2.5 text-center border-b border-[var(--surface-border)]">
                  Xoá
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="group">
                  <td className="px-2.5 py-2 border-b border-r border-[var(--surface-border)] bg-[var(--surface-bg)]/70 align-top">
                    <input
                      type="text"
                      aria-label={`Tên khung giờ hàng ${row.rowIndex + 1}`}
                      value={row.timeLabel}
                      onChange={(e) => onUpdateTimeLabel(row.id, e.target.value)}
                      className="w-full bg-transparent text-xs font-medium text-[var(--text-primary)] tabular-nums px-1 py-1 rounded focus:outline-none focus:ring-1 focus:ring-[var(--accent-color)]"
                    />
                  </td>

                  {DAY_COLUMNS.map((day) => {
                    const cell = row.cells[day.key] || { subject: '', room: '', color: 'none' };
                    const isEditing =
                      editingCell?.rowId === row.id && editingCell?.day === day.key;
                    const bgHex = getCellHex(cell.color);

                    return (
                      <td
                        key={day.key}
                        className="border-b border-r last:border-r-0 border-[var(--surface-border)] p-1.5 align-top transition-colors"
                        style={{
                          backgroundColor: bgHex !== 'transparent' ? bgHex : undefined,
                        }}
                      >
                        {isEditing ? (
                          <div className="space-y-1.5 p-1 rounded-lg bg-[var(--surface-card)] border border-[var(--accent-color)] shadow-sm">
                            <input
                              type="text"
                              autoFocus
                              aria-label={`Môn học ${day.label} ${row.timeLabel}`}
                              value={draftSubject}
                              onChange={(e) => setDraftSubject(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEdit();
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              placeholder="Môn học..."
                              className="w-full rounded border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2 py-1 text-xs text-[var(--text-primary)]"
                            />
                            <input
                              type="text"
                              aria-label={`Phòng học ${day.label} ${row.timeLabel}`}
                              value={draftRoom}
                              onChange={(e) => setDraftRoom(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEdit();
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              placeholder="Phòng / Ghi chú"
                              className="w-full rounded border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                            />
                            <div className="flex items-center justify-between gap-1 pt-0.5">
                              <div className="flex items-center gap-1">
                                {TIMETABLE_CELL_COLORS.map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    aria-label={`Màu ô ${c.label}`}
                                    onClick={() => setDraftColor(c.id)}
                                    className={`w-3.5 h-3.5 rounded-full border ${
                                      draftColor === c.id
                                        ? 'ring-2 ring-[var(--accent-color)] border-transparent'
                                        : 'border-neutral-300'
                                    }`}
                                    style={{
                                      backgroundColor:
                                        c.hex === 'transparent' ? '#FFFFFF' : c.hex,
                                    }}
                                  />
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={commitEdit}
                                className="px-2 py-0.5 rounded text-[11px] font-medium text-white bg-[var(--accent-color)]"
                              >
                                Lưu
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(row, day.key)}
                            aria-label={`Sửa ô ${day.label} - ${row.timeLabel}: ${
                              cell.subject || 'Trống'
                            }`}
                            className="w-full min-h-[52px] text-left rounded-md px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex flex-col justify-center"
                          >
                            {cell.subject ? (
                              <>
                                <span
                                  className={`text-xs font-semibold leading-snug ${
                                    bgHex !== 'transparent'
                                      ? 'text-neutral-900'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {cell.subject}
                                </span>
                                {cell.room && (
                                  <span
                                    className={`text-[11px] ${
                                      bgHex !== 'transparent'
                                        ? 'text-neutral-700'
                                        : 'text-[var(--text-secondary)]'
                                    }`}
                                  >
                                    {cell.room}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-[11px] text-[var(--text-secondary)]/50">
                                + Nhập môn
                              </span>
                            )}
                          </button>
                        )}
                      </td>
                    );
                  })}

                  <td className="px-2 py-2 border-b border-[var(--surface-border)] text-center align-middle">
                    <button
                      type="button"
                      aria-label={`Xoá hàng ${row.timeLabel}`}
                      onClick={() => {
                        onPlayClick();
                        onDeleteRow(row.id);
                      }}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-red-600 hover:bg-[var(--surface-muted)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
