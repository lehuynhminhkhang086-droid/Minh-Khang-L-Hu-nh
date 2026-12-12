import React, { useRef, useState } from 'react';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface ChatbotDrawerProps {
  userName: string;
  contextSummary: string;
  onPlayClick: () => void;
}

const QUICK_PROMPTS = [
  'Cách tóm tắt báo bài tự động?',
  'Cách sao lưu và khôi phục bằng file ZIP?',
  'Cách ghim Widget lên Windows Taskbar?',
  'Các phím tắt nhanh trong app là gì?',
];

export const ChatbotDrawer: React.FC<ChatbotDrawerProps> = ({
  userName,
  contextSummary,
  onPlayClick,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Chào ${userName}! Mình là Trợ lý Lumen. Bạn cần hướng dẫn dùng tính năng nào trong app hay muốn hỏi bài học hôm nay?`,
    },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;
    onPlayClick();

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          userName,
          contextSummary,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể kết nối trợ lý.');
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: data.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Đã có lỗi xảy ra, bạn thử lại nhé.',
        },
      ]);
    } finally {
      setIsSending(false);
      setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          onPlayClick();
          setIsOpen((prev) => !prev);
        }}
        aria-label="Mở chatbot hỗ trợ dùng app"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-medium text-white bg-[var(--accent-color)] shadow-lg hover:opacity-95 transition-opacity"
      >
        <MessageCircle className="w-4 h-4" />
        <span>Trợ lý Lumen</span>
      </button>

      {isOpen && (
        <section
          aria-label="Chatbot hỗ trợ dùng app"
          className="fixed bottom-20 right-5 z-50 w-[min(92vw,380px)] h-[480px] rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[var(--surface-border)] bg-[var(--surface-bg)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-text)]" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Trợ lý hỗ trợ học tập & dùng app
              </h3>
            </div>
            <button
              type="button"
              aria-label="Đóng chatbot"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'text-white bg-[var(--accent-color)]'
                      : 'border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="text-xs text-[var(--text-secondary)]">Trợ lý đang soạn câu trả lời...</div>
            )}
          </div>

          {/* Quick Prompt Starters */}
          <div className="px-3 py-2 border-t border-[var(--surface-border)] flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-[var(--surface-border)] flex items-center gap-2"
          >
            <input
              type="text"
              aria-label="Nhập câu hỏi cho Trợ lý Lumen"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi cách dùng app hoặc bài học..."
              className="flex-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="p-2 rounded-xl text-white bg-[var(--accent-color)] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
