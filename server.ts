import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lumenstudy' });
  });

  app.post('/api/ai/summarize', async (req, res) => {
    try {
      const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';
      if (!rawText) {
        return res.status(400).json({ error: 'Vui lòng nhập nội dung báo bài cần tóm tắt.' });
      }
      if (rawText.length > 8000) {
        return res.status(400).json({ error: 'Nội dung báo bài quá dài (tối đa 8.000 ký tự).' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets để sử dụng tóm tắt AI.',
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Hãy đọc kỹ nội dung báo bài / thông báo học tập sau đây và tóm tắt ngắn gọn, rõ ràng bằng tiếng Việt, đồng thời tách thành các nhiệm vụ học tập cụ thể để đưa vào kế hoạch:\n\n${rawText}`,
        config: {
          systemInstruction:
            'Bạn là trợ lý học tập thông minh cho học sinh/sinh viên Việt Nam. Trả về JSON đúng cấu trúc: summary (tóm tắt 2-4 câu súc tích), keyReminders (danh sách lưu ý quan trọng nếu có), và tasks (danh sách nhiệm vụ cụ thể với title, subject, estimatedMinutes từ 15-180, dueDate dạng YYYY-MM-DD hoặc mô tả ngắn, priority là high/medium/low, notes).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Tóm tắt súc tích nội dung báo bài.' },
              keyReminders: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Các lưu ý hoặc hạn chót quan trọng.',
              },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subject: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    dueDate: { type: Type.STRING },
                    priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
                    notes: { type: Type.STRING },
                  },
                  required: ['title', 'subject', 'estimatedMinutes', 'priority'],
                },
              },
            },
            required: ['summary', 'tasks'],
          },
        },
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        return res.status(502).json({ error: 'AI không trả về dữ liệu. Vui lòng thử lại.' });
      }

      const parsed = JSON.parse(text);
      return res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối AI khi tóm tắt báo bài.';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
      const userName = typeof req.body?.userName === 'string' ? req.body.userName.trim() : 'bạn';
      const contextSummary = typeof req.body?.contextSummary === 'string' ? req.body.contextSummary : '';

      if (!message) {
        return res.status(400).json({ error: 'Vui lòng nhập câu hỏi.' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets để trò chuyện với trợ lý.',
        });
      }

      const formattedHistory = history
        .filter((h: unknown): h is { role: string; text: string } => Boolean(h && typeof h === 'object' && 'text' in h))
        .map((h: { role: string; text: string }) => `${h.role === 'user' ? 'Người dùng' : 'Trợ lý Lumen'}: ${String(h.text)}`)
        .join('\n');

      const prompt = [
        formattedHistory ? `Lịch sử trò chuyện gần đây:\n${formattedHistory}` : '',
        contextSummary ? `Trạng thái học tập hiện tại của ${userName}: ${contextSummary}` : '',
        `Câu hỏi mới của ${userName}: ${message}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: `Bạn là Trợ lý Lumen — người bạn đồng hành thân thiện, nhẹ nhàng trong ứng dụng học tập LumenStudy.
Hãy trả lời bằng tiếng Việt tự nhiên, ngắn gọn, ấm áp và dễ hiểu.
Bạn hỗ trợ 2 việc:
1. Hướng dẫn dùng app LumenStudy:
- Tóm tắt báo bài: Vào mục "Tổng quan & Báo bài", dán nội dung báo bài và nhấn "Tóm tắt & Tách nhiệm vụ" để tự thêm vào kế hoạch.
- Phân chia kế hoạch & thống kê: Mục "Kế hoạch" cho phép tìm kiếm nhiệm vụ, chỉnh mục tiêu ngày, chỉnh thời gian, đánh dấu Chưa hoàn thành (0%), Hoàn thành 50%, Hoàn thành (100%) và nhấn "Sắp xếp hợp lý".
- Ôn Flashcards: Mục "Ôn Flashcards" giúp lật thẻ tự kiểm tra câu hỏi/đáp án, thêm thẻ mới và đánh dấu đã thuộc (+5 điểm thưởng).
- Thời khoá biểu dạng Excel: Mục "Thời khoá biểu" cho phép bấm trực tiếp vào ô để sửa môn học, phòng học, đổi màu ô và xuất CSV.
- Pomodoro, Chế độ Zen & Nhạc nền: Mục "Pomodoro" có chế độ Tập trung Sâu (Zen) toàn màn hình, 6 kiểu chuông dịu nhẹ và nhạc nền tập trung có tính năng vòng lặp (Paper Walls at Daybreak, Mưa nhẹ, Lo-Fi ấm, Gió rừng).
- Màu sắc & Hiệu ứng: Trong "Tuỳ chỉnh", có 8 bảng màu be/trắng/pastel kèm hiệu ứng giao diện nhẹ (Quầng sáng dịu, Cánh hoa rơi, Giấy mỹ thuật, Tối giản).
- Lưu dữ liệu 2 cách: (1) Tải & nạp lại file .zip trong mục "Sao lưu & Đồng bộ"; (2) Lưu cục bộ trên máy hoặc đăng nhập Gmail để đồng bộ thời gian thực.
- Tiện ích khác: Mục "Widget" riêng để bật Widget nổi / cửa sổ thu gọn, Chế độ tối tự động, Tiết kiệm pin (Eco Mode), Auto-Save bật/tắt, Phím tắt toàn cục (Alt+P, Alt+F, Alt+D, Alt+W, Alt+Q, Alt+/), nút Tắt App chào tạm biệt phong cách osu!.
2. Giải đáp thắc mắc học tập, gợi ý phương pháp ôn thi hiệu quả.`,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        return res.status(502).json({ error: 'Trợ lý chưa phản hồi được, bạn thử lại nhé.' });
      }
      return res.json({ reply });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể kết nối Trợ lý Lumen.';
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*path}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LumenStudy server listening on http://localhost:${PORT}`);
  });
}

startServer();
