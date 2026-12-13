import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { FlashcardItem } from '../types/study';

interface FlashcardsViewProps {
  cards: FlashcardItem[];
  onAddCard: (front: string, back: string, subject: string) => void;
  onToggleMastered: (id: string, mastered: boolean) => void;
  onDeleteCard: (id: string) => void;
  onFlipSound: () => void;
  onPlayClick: () => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  cards,
  onAddCard,
  onToggleMastered,
  onDeleteCard,
  onFlipSound,
  onPlayClick,
}) => {
  const [filter, setFilter] = useState<'all' | 'review' | 'mastered'>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [subject, setSubject] = useState('Chung');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredCards = useMemo(() => {
    if (filter === 'review') return cards.filter((c) => !c.mastered);
    if (filter === 'mastered') return cards.filter((c) => c.mastered);
    return cards;
  }, [cards, filter]);

  const safeIndex =
    filteredCards.length === 0 ? 0 : Math.min(currentIndex, filteredCards.length - 1);
  const activeCard = filteredCards[safeIndex] || null;
  const masteredCount = cards.filter((c) => c.mastered).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) {
      setFormError('Vui lòng nhập đầy đủ cả mặt trước (câu hỏi) và mặt sau (đáp án).');
      return;
    }
    onPlayClick();
    onAddCard(front.trim(), back.trim(), subject.trim() || 'Chung');
    setFront('');
    setBack('');
    setFormError(null);
    setShowAddForm(false);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[var(--accent-text)]" />
              Thẻ ghi nhớ chủ động (Flashcards)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Lật thẻ để tự kiểm tra công thức, từ vựng và kiến thức trọng tâm ({masteredCount}/{cards.length} thẻ đã thuộc).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-muted)]"
              role="tablist"
              aria-label="Lọc thẻ ghi nhớ"
            >
              {(
                [
                  ['all', `Tất cả (${cards.length})`],
                  ['review', `Cần ôn (${cards.length - masteredCount})`],
                  ['mastered', `Đã thuộc (${masteredCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  onClick={() => {
                    onPlayClick();
                    setFilter(key);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === key
                      ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setShowAddForm((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-color)] hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Tạo thẻ mới
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label htmlFor="fc-subject" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Môn học
                </label>
                <input
                  id="fc-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="fc-front" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Mặt trước (Câu hỏi / Từ vựng)
                </label>
                <input
                  id="fc-front"
                  type="text"
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  placeholder="Ví dụ: Công thức tính vận tốc trung bình?"
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="fc-back" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Mặt sau (Đáp án / Giải thích)
                </label>
                <input
                  id="fc-back"
                  type="text"
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  placeholder="v = s / t"
                  className="w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] text-[var(--text-secondary)]"
              >
                Huỷ
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-[var(--accent-color)]"
              >
                Lưu thẻ ghi nhớ
              </button>
            </div>
          </form>
        )}

        {/* Active Interactive Flip Card */}
        {activeCard ? (
          <div className="space-y-4">
            <motion.button
              type="button"
              key={`${activeCard.id}-${isFlipped ? 'back' : 'front'}`}
              initial={{ opacity: 0.65, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => {
                onFlipSound();
                setIsFlipped((p) => !p);
              }}
              aria-label={isFlipped ? 'Nhấn để lật về mặt trước' : 'Nhấn để lật xem đáp án'}
              className={`w-full min-h-[220px] rounded-2xl border p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-3 transition-colors ${
                isFlipped
                  ? 'border-[var(--accent-color)] bg-[var(--accent-soft)]'
                  : 'border-[var(--surface-border)] bg-[var(--surface-bg)] hover:border-[var(--accent-color)]/60'
              }`}
            >
              <span className="text-xs font-medium text-[var(--accent-text)]">
                {activeCard.subject} · {isFlipped ? 'Mặt sau (Đáp án)' : 'Mặt trước (Câu hỏi)'}
              </span>
              <p className="text-lg sm:text-xl font-semibold text-[var(--text-primary)] max-w-xl whitespace-pre-line leading-relaxed">
                {isFlipped ? activeCard.back : activeCard.front}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] pt-2">
                <RotateCw className="w-3.5 h-3.5" />
                Nhấp vào thẻ để lật
              </span>
            </motion.button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Thẻ trước"
                  onClick={() => {
                    onPlayClick();
                    setIsFlipped(false);
                    setCurrentIndex((prev) =>
                      prev <= 0 ? filteredCards.length - 1 : prev - 1
                    );
                  }}
                  className="p-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)] px-1">
                  Thẻ {safeIndex + 1} / {filteredCards.length}
                </span>
                <button
                  type="button"
                  aria-label="Thẻ tiếp theo"
                  onClick={() => {
                    onPlayClick();
                    setIsFlipped(false);
                    setCurrentIndex((prev) =>
                      prev >= filteredCards.length - 1 ? 0 : prev + 1
                    );
                  }}
                  className="p-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)] hover:border-[var(--accent-color)]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleMastered(activeCard.id, !activeCard.mastered)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                    activeCard.mastered
                      ? 'border border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'text-white bg-[var(--accent-color)]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {activeCard.mastered ? 'Đã thuộc (Đặt lại cần ôn)' : 'Đánh dấu đã thuộc'}
                </button>
                <button
                  type="button"
                  aria-label={`Xoá thẻ '${activeCard.front}'`}
                  onClick={() => {
                    onPlayClick();
                    onDeleteCard(activeCard.id);
                    setIsFlipped(false);
                  }}
                  className="p-2 rounded-xl border border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--surface-border)] py-12 px-4 text-center space-y-2">
            <Layers className="w-6 h-6 mx-auto text-[var(--text-secondary)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Chưa có thẻ nào trong mục này
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Nhấn "Tạo thẻ mới" để thêm câu hỏi và đáp án ôn tập nhé.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
