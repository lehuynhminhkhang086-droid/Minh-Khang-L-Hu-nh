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

const SERVER_APP_VERSION = '1.4.0';

function compareSemverServer(a: string, b: string): number {
  const clean = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function getReleasesDir(): string {
  return path.resolve(__dirname, 'releases');
}

function inspectReleaseArtifacts() {
  const releasesDir = getReleasesDir();
  let manifest: {
    version?: string;
    notes?: string;
    exeFile?: string;
    exeUrl?: string;
    publishedAt?: string;
  } = {};

  try {
    const manifestPath = path.join(releasesDir, 'latest.json');
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    }
  } catch {
    // Ignore malformed optional manifest
  }

  let exeFileName: string | null = null;
  let exeFilePath: string | null = null;
  let exeSizeBytes = 0;
  let publishedAt = manifest.publishedAt || new Date().toISOString().slice(0, 10);

  try {
    if (fs.existsSync(releasesDir)) {
      const entries = fs.readdirSync(releasesDir).filter((f) => f.toLowerCase().endsWith('.exe'));
      const preferred =
        manifest.exeFile && entries.includes(manifest.exeFile)
          ? manifest.exeFile
          : entries.sort().reverse()[0];
      if (preferred) {
        const candidatePath = path.join(releasesDir, preferred);
        const stat = fs.statSync(candidatePath);
        if (stat.isFile()) {
          exeFileName = preferred;
          exeFilePath = candidatePath;
          exeSizeBytes = stat.size;
          publishedAt = stat.mtime.toISOString().slice(0, 10);
        }
      }
    }
  } catch {
    // Ignore fs read issues
  }

  const rawExternalExeUrl =
    (typeof process.env.APP_EXE_DOWNLOAD_URL === 'string' && process.env.APP_EXE_DOWNLOAD_URL.trim()) ||
    (typeof manifest.exeUrl === 'string' && manifest.exeUrl.trim()) ||
    '';
  const externalExeUrl = /^https?:\/\/.+/i.test(rawExternalExeUrl) ? rawExternalExeUrl : '';

  // Extract semver from exe filename if present (e.g. LumenStudy-Setup-1.5.0.exe)
  let versionFromExeName = '';
  if (exeFileName) {
    const m = exeFileName.match(/(\d+\.\d+\.\d+)/);
    if (m) versionFromExeName = m[1];
  }

  const rawEnvVersion =
    typeof process.env.APP_LATEST_VERSION === 'string' ? process.env.APP_LATEST_VERSION.trim().replace(/^v/i, '') : '';
  const validEnvVersion = /^\d+\.\d+\.\d+$/.test(rawEnvVersion) ? rawEnvVersion : '';
  const rawManifestVersion =
    typeof manifest.version === 'string' ? manifest.version.trim().replace(/^v/i, '') : '';
  const validManifestVersion = /^\d+\.\d+\.\d+$/.test(rawManifestVersion) ? rawManifestVersion : '';

  const candidateVersion = validEnvVersion || validManifestVersion || versionFromExeName || SERVER_APP_VERSION;
  const latestVersion =
    compareSemverServer(candidateVersion, SERVER_APP_VERSION) >= 0
      ? candidateVersion
      : SERVER_APP_VERSION;

  const rawEnvNotes =
    typeof process.env.APP_UPDATE_NOTES === 'string' ? process.env.APP_UPDATE_NOTES.trim() : '';
  const rawManifestNotes =
    typeof manifest.notes === 'string' ? manifest.notes.trim() : '';

  const releaseNotes =
    (rawEnvNotes.length >= 6 ? rawEnvNotes : '') ||
    (rawManifestNotes.length >= 6 ? rawManifestNotes : '') ||
    'Tối ưu hiệu năng, đồng bộ bản cài .exe qua Docker và bảo toàn 100% dữ liệu học tập hiện có.';

  const exeAvailable = Boolean(exeFilePath || externalExeUrl);
  const downloadUrl = exeFilePath
    ? '/api/updates/download-exe'
    : externalExeUrl || null;

  return {
    currentServerVersion: SERVER_APP_VERSION,
    latestVersion,
    exeAvailable,
    exeFileName: exeFileName || (externalExeUrl ? path.basename(externalExeUrl) : null),
    exeFilePath,
    exeSizeBytes,
    externalExeUrl,
    downloadUrl,
    releaseNotes,
    publishedAt,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lumenstudy', version: SERVER_APP_VERSION });
  });

  app.get('/api/updates/check', (req, res) => {
    const clientVersion =
      typeof req.query.current === 'string' && req.query.current.trim()
        ? req.query.current.trim()
        : SERVER_APP_VERSION;
    const info = inspectReleaseArtifacts();
    const hasNewerVersion = compareSemverServer(info.latestVersion, clientVersion) > 0;
    const hasUpdate = hasNewerVersion || (info.exeAvailable && compareSemverServer(info.latestVersion, clientVersion) >= 0 && clientVersion !== info.latestVersion);

    res.json({
      currentClientVersion: clientVersion,
      currentServerVersion: info.currentServerVersion,
      latestVersion: info.latestVersion,
      hasUpdate: hasNewerVersion || hasUpdate,
      exeAvailable: info.exeAvailable,
      exeFileName: info.exeFileName,
      exeSizeBytes: info.exeSizeBytes,
      downloadUrl: info.downloadUrl,
      releaseNotes: info.releaseNotes,
      publishedAt: info.publishedAt,
    });
  });

  app.get('/api/updates/download-exe', (_req, res) => {
    const info = inspectReleaseArtifacts();
    if (info.exeFilePath && info.exeFileName && fs.existsSync(info.exeFilePath)) {
      return res.download(info.exeFilePath, info.exeFileName);
    }
    if (info.externalExeUrl) {
      return res.redirect(302, info.externalExeUrl);
    }
    return res.status(404).json({
      error:
        'Chưa tìm thấy tệp .exe trong thư mục ./releases của Docker. Hãy đặt file .exe vào ./releases hoặc cấu hình APP_EXE_DOWNLOAD_URL.',
    });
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
