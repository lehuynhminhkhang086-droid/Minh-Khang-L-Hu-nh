import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const args = new Set(process.argv.slice(2));
const withExe = args.has('--exe');
const withShortcut = args.has('--shortcut');
const forceInstall = args.has('--reinstall');
const dryRun = args.has('--dry-run');

function run(cmd, cwd = ROOT_DIR) {
  console.log(`\n> ${cmd}`);
  if (!dryRun) {
    execSync(cmd, { cwd, stdio: 'inherit' });
  }
}

function checkNodeVersion() {
  const major = parseInt(process.versions.node.split('.')[0], 10);
  if (Number.isNaN(major) || major < 18) {
    throw new Error(
      `Yêu cầu Node.js >= 18 (hiện tại đang dùng v${process.versions.node}). Hãy nâng cấp Node.js trước.`
    );
  }
  console.log(`[1/5] Node.js v${process.versions.node} — hợp lệ.`);
}

function ensureEnvFile() {
  const envExamplePath = path.join(ROOT_DIR, '.env.example');
  const envPath = path.join(ROOT_DIR, '.env');

  if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
    if (!dryRun) {
      fs.copyFileSync(envExamplePath, envPath);
    }
    console.log('[2/5] Đã tạo file .env từ .env.example (bạn có thể điền GEMINI_API_KEY sau).');
  } else {
    console.log('[2/5] Đã có sẵn file .env.');
  }
}

function installDependencies() {
  const nodeModulesPath = path.join(ROOT_DIR, 'node_modules');
  if (forceInstall || !fs.existsSync(nodeModulesPath)) {
    console.log('[3/5] Đang cài đặt các gói phụ thuộc (npm install)...');
    run('npm install');
  } else {
    console.log('[3/5] Thư mục node_modules đã tồn tại (dùng --reinstall nếu muốn cài lại).');
  }
}

function buildWebApp() {
  console.log('[4/5] Đang build ứng dụng LumenStudy (npm run build)...');
  run('npm run build');
}

function runOptionalSteps() {
  if (withExe) {
    console.log('[5/5] Đang đóng gói bộ cài Windows .exe vào ./releases...');
    run('node scripts/build-exe.mjs --skip-vite');
  }

  if (withShortcut) {
    console.log('[+] Đang tạo Shortcut LumenStudy trên Desktop / Menu...');
    run('node scripts/create-shortcut.mjs');
  }

  if (!withExe && !withShortcut) {
    console.log('[5/5] Thiết lập app hoàn tất!');
  }
}

function main() {
  console.log('=== LumenStudy · Trình khởi tạo & cài đặt App (Node.js) ===');
  if (dryRun) {
    console.log('(Chế độ --dry-run: kiểm tra quy trình, không ghi hay chạy lệnh thực tế)');
  }

  checkNodeVersion();
  ensureEnvFile();
  installDependencies();
  buildWebApp();
  runOptionalSteps();

  console.log('\nXong! Các lệnh dùng nhanh tiếp theo:');
  console.log('  - Chạy app web/server : npm run dev (mở http://localhost:3000)');
  console.log('  - Đóng gói file .exe  : npm run build:exe');
  console.log('  - Tạo Shortcut máy    : npm run shortcut');
}

main();
