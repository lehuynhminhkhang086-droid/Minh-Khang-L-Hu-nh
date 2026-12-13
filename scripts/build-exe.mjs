import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ELECTRON_DIR = path.join(ROOT_DIR, 'electron');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const ELECTRON_DIST_DIR = path.join(ELECTRON_DIR, 'dist');
const RELEASES_DIR = path.join(ROOT_DIR, 'releases');

const args = new Set(process.argv.slice(2));
const skipVite = args.has('--skip-vite');
const skipInstall = args.has('--skip-install');
const dryCheck = args.has('--dry-check');

function resolveAppVersion() {
  const envVer = process.env.APP_LATEST_VERSION?.trim();
  if (envVer) return envVer.replace(/^v/i, '');

  const studyLogicPath = path.join(ROOT_DIR, 'src', 'utils', 'studyLogic.ts');
  if (fs.existsSync(studyLogicPath)) {
    const content = fs.readFileSync(studyLogicPath, 'utf-8');
    const match = content.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
    if (match?.[1]) return match[1];
  }
  return '1.4.0';
}

function run(cmd, cwd = ROOT_DIR) {
  console.log(`\n> [${path.basename(cwd)}] ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function main() {
  const version = resolveAppVersion();
  console.log(`LumenStudy .exe Builder — Phiên bản mục tiêu: v${version}`);

  if (dryCheck) {
    console.log('Dry check OK:', { version, ELECTRON_DIR, RELEASES_DIR });
    return;
  }

  // 1. Build Vite web bundle
  if (!skipVite) {
    run('npm run build', ROOT_DIR);
  }

  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('Không tìm thấy thư mục dist/. Hãy chạy npm run build trước.');
  }

  // 2. Sync dist/ and logo icon into electron/
  fs.rmSync(ELECTRON_DIST_DIR, { recursive: true, force: true });
  fs.cpSync(DIST_DIR, ELECTRON_DIST_DIR, { recursive: true });

  const sourceLogo = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'image_6a2b3fd0.png');
  const fallbackLogo = path.join(ROOT_DIR, 'public', 'pwa-512x512.png');
  const iconSource = fs.existsSync(sourceLogo) ? sourceLogo : fallbackLogo;
  fs.copyFileSync(iconSource, path.join(ELECTRON_DIR, 'icon.png'));

  // 3. Sync version inside electron/package.json
  const electronPkgPath = path.join(ELECTRON_DIR, 'package.json');
  const electronPkg = JSON.parse(fs.readFileSync(electronPkgPath, 'utf-8'));
  electronPkg.version = version;
  fs.writeFileSync(electronPkgPath, `${JSON.stringify(electronPkg, null, 2)}\n`, 'utf-8');

  // 4. Install electron dependencies if missing
  if (!skipInstall && !fs.existsSync(path.join(ELECTRON_DIR, 'node_modules'))) {
    run('npm install', ELECTRON_DIR);
  }

  // 5. Build Windows NSIS .exe into ./releases
  fs.mkdirSync(RELEASES_DIR, { recursive: true });
  run('npx electron-builder --win nsis --config electron-builder.yml', ELECTRON_DIR);

  // 6. Update releases/latest.json so Docker /api/updates/check detects the new .exe immediately
  const exeFiles = fs
    .readdirSync(RELEASES_DIR)
    .filter((f) => f.toLowerCase().endsWith('.exe'))
    .sort()
    .reverse();

  const expectedExe = `LumenStudy-Setup-${version}.exe`;
  const exeFile = exeFiles.includes(expectedExe) ? expectedExe : exeFiles[0];

  if (exeFile) {
    const notes =
      process.env.APP_UPDATE_NOTES?.trim() ||
      `Phát hành bộ cài LumenStudy v${version} (.exe). Dữ liệu bài tập, thời khoá biểu & chuỗi ngày được giữ nguyên 100%.`;
    const manifest = {
      version,
      exeFile,
      notes,
      publishedAt: new Date().toISOString().slice(0, 10),
    };
    fs.writeFileSync(
      path.join(RELEASES_DIR, 'latest.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
      'utf-8'
    );
    console.log(`\nHoàn tất! Đã tạo: releases/${exeFile} và cập nhật releases/latest.json`);
  } else {
    console.warn('\nCảnh báo: Không thấy file .exe đầu ra trong thư mục releases/.');
  }
}

main();
