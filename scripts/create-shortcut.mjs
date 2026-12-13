import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function parseArgs(argv) {
  let appUrl = 'http://localhost:3000';
  let dryRun = false;
  let customName = 'LumenStudy';

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--url' && argv[i + 1]) {
      appUrl = argv[++i];
    } else if (arg === '--name' && argv[i + 1]) {
      customName = argv[++i];
    }
  }
  return { appUrl, dryRun, customName };
}

function findInstalledOrBuiltExe() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || '';
    const installedCandidates = [
      path.join(localAppData, 'Programs', 'LumenStudy', 'LumenStudy.exe'),
      path.join(localAppData, 'Programs', 'lumenstudy', 'LumenStudy.exe'),
    ];
    for (const candidate of installedCandidates) {
      if (candidate && fs.existsSync(candidate)) {
        return { kind: 'installed-exe', target: candidate, args: '' };
      }
    }
  }

  const electronDir = path.join(ROOT_DIR, 'electron');
  const electronBin =
    process.platform === 'win32'
      ? path.join(electronDir, 'node_modules', '.bin', 'electron.cmd')
      : path.join(electronDir, 'node_modules', '.bin', 'electron');
  const electronMain = path.join(electronDir, 'main.cjs');

  if (fs.existsSync(electronBin) && fs.existsSync(electronMain)) {
    return { kind: 'electron-local', target: electronBin, args: `"${electronMain}"` };
  }

  const releasesDir = path.join(ROOT_DIR, 'releases');
  if (fs.existsSync(releasesDir)) {
    const setupExe = fs
      .readdirSync(releasesDir)
      .filter((f) => f.toLowerCase().endsWith('.exe'))
      .sort()
      .reverse()[0];
    if (setupExe) {
      return {
        kind: 'setup-exe',
        target: path.join(releasesDir, setupExe),
        args: '',
      };
    }
  }

  return null;
}

function findBrowserOnWindows() {
  const candidates = [
    path.join(process.env['PROGRAMFILES(X86)'] || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.PROGRAMFILES || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.PROGRAMFILES || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function ensureWindowsIcon(targetDir) {
  const iconPng = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'image_6a2b3fd0.png');
  const fallbackPng = path.join(ROOT_DIR, 'public', 'pwa-512x512.png');
  const src = fs.existsSync(iconPng) ? iconPng : fallbackPng;
  if (!fs.existsSync(src)) return '';

  // Copy PNG beside launcher script for reference; .exe uses embedded icon automatically
  const outPng = path.join(targetDir, 'lumenstudy-icon.png');
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(src, outPng);
  return outPng;
}

function createWindowsShortcut({ shortcutPath, targetPath, args, workingDir, iconLocation, description }) {
  const psScript = `
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($env:LUMEN_SC_PATH)
$sc.TargetPath = $env:LUMEN_SC_TARGET
if ($env:LUMEN_SC_ARGS) { $sc.Arguments = $env:LUMEN_SC_ARGS }
if ($env:LUMEN_SC_WORKDIR) { $sc.WorkingDirectory = $env:LUMEN_SC_WORKDIR }
if ($env:LUMEN_SC_ICON) { $sc.IconLocation = $env:LUMEN_SC_ICON }
if ($env:LUMEN_SC_DESC) { $sc.Description = $env:LUMEN_SC_DESC }
$sc.Save()
`;

  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
    stdio: 'inherit',
    env: {
      ...process.env,
      LUMEN_SC_PATH: shortcutPath,
      LUMEN_SC_TARGET: targetPath,
      LUMEN_SC_ARGS: args || '',
      LUMEN_SC_WORKDIR: workingDir || ROOT_DIR,
      LUMEN_SC_ICON: iconLocation || '',
      LUMEN_SC_DESC: description || 'LumenStudy — Không Gian Học Tập Tối Giản',
    },
  });
}

function main() {
  const { appUrl, dryRun, customName } = parseArgs(process.argv.slice(2));
  const platform = process.platform;
  const home = os.homedir();

  console.log(`=== LumenStudy · Tạo Shortcut (${platform}) ===`);

  const exeTarget = findInstalledOrBuiltExe();
  const iconSrc = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'image_6a2b3fd0.png');

  if (platform === 'win32') {
    const desktopDir = path.join(home, 'Desktop');
    const startMenuDir = path.join(
      process.env.APPDATA || path.join(home, 'AppData', 'Roaming'),
      'Microsoft',
      'Windows',
      'Start Menu',
      'Programs'
    );

    let targetPath = '';
    let args = '';
    let workingDir = ROOT_DIR;
    let iconLocation = '';

    if (exeTarget && exeTarget.kind === 'installed-exe') {
      targetPath = exeTarget.target;
      workingDir = path.dirname(exeTarget.target);
      iconLocation = `${exeTarget.target},0`;
    } else if (exeTarget && exeTarget.kind === 'electron-local') {
      targetPath = exeTarget.target;
      args = exeTarget.args;
      workingDir = path.join(ROOT_DIR, 'electron');
    } else {
      // Create a reliable app-mode launcher batch script that opens Edge/Chrome in standalone app window
      const scriptsOutDir = path.join(ROOT_DIR, 'scripts');
      ensureWindowsIcon(scriptsOutDir);
      const browserExe = findBrowserOnWindows();
      const launcherCmdPath = path.join(scriptsOutDir, 'launch-lumenstudy.cmd');
      const launcherBody = browserExe
        ? `@echo off\r\ncd /d "${ROOT_DIR}"\r\nstart "" "${browserExe}" --app=${appUrl}\r\n`
        : `@echo off\r\ncd /d "${ROOT_DIR}"\r\nstart "" "${appUrl}"\r\n`;

      if (!dryRun) {
        fs.writeFileSync(launcherCmdPath, launcherBody, 'utf-8');
      }
      targetPath = browserExe || launcherCmdPath;
      args = browserExe ? `--app=${appUrl}` : '';
      iconLocation = browserExe ? `${browserExe},0` : '';
    }

    const targets = [
      path.join(desktopDir, `${customName}.lnk`),
      path.join(startMenuDir, `${customName}.lnk`),
    ];

    if (dryRun) {
      console.log('Dry-run Windows shortcuts:', { targets, targetPath, args, workingDir, iconLocation });
      return;
    }

    for (const scPath of targets) {
      fs.mkdirSync(path.dirname(scPath), { recursive: true });
      createWindowsShortcut({
        shortcutPath: scPath,
        targetPath,
        args,
        workingDir,
        iconLocation,
        description: 'LumenStudy — Không Gian Học Tập Tối Giản',
      });
      console.log(`Đã tạo shortcut: ${scPath}`);
    }
    return;
  }

  if (platform === 'linux') {
    const applicationsDir = path.join(home, '.local', 'share', 'applications');
    const desktopDir = path.join(home, 'Desktop');
    const desktopFileName = 'lumenstudy.desktop';
    const execCmd = exeTarget
      ? `"${exeTarget.target}" ${exeTarget.args}`.trim()
      : `xdg-open ${appUrl}`;

    const content = [
      '[Desktop Entry]',
      'Type=Application',
      `Name=${customName}`,
      'Comment=Không gian học tập tối giản màu Be & Trắng',
      `Exec=${execCmd}`,
      `Icon=${iconSrc}`,
      'Terminal=false',
      'Categories=Education;Utility;',
      '',
    ].join('\n');

    if (dryRun) {
      console.log('Dry-run Linux .desktop entry:\n' + content);
      return;
    }

    fs.mkdirSync(applicationsDir, { recursive: true });
    const appDesktopPath = path.join(applicationsDir, desktopFileName);
    fs.writeFileSync(appDesktopPath, content, { mode: 0o755 });
    console.log(`Đã tạo shortcut ứng dụng: ${appDesktopPath}`);

    if (fs.existsSync(desktopDir)) {
      const userDesktopPath = path.join(desktopDir, `${customName}.desktop`);
      fs.writeFileSync(userDesktopPath, content, { mode: 0o755 });
      console.log(`Đã tạo shortcut Desktop: ${userDesktopPath}`);
    }
    return;
  }

  if (platform === 'darwin') {
    const desktopDir = path.join(home, 'Desktop');
    const commandPath = path.join(desktopDir, `${customName}.command`);
    const body = `#!/bin/bash\ncd "${ROOT_DIR}"\nopen "${appUrl}"\n`;

    if (dryRun) {
      console.log('Dry-run macOS .command:', { commandPath, appUrl });
      return;
    }

    fs.writeFileSync(commandPath, body, { mode: 0o755 });
    console.log(`Đã tạo shortcut macOS: ${commandPath}`);
    return;
  }

  console.log(`Nền tảng ${platform} chưa hỗ trợ tạo shortcut tự động.`);
}

main();
