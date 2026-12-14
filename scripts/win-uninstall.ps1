[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$LocalInstallDir = Join-Path $env:LOCALAPPDATA "LumenStudy"
$DesktopShortcut = Join-Path ([Environment]::GetFolderPath("Desktop")) "LumenStudy.lnk"
$StartMenuShortcut = Join-Path ([Environment]::GetFolderPath("Programs")) "LumenStudy.lnk"

Write-Host "=== Go cai dat Shortcut & Launcher LumenStudy ===" -ForegroundColor Cyan

if (Test-Path $DesktopShortcut) {
    Remove-Item $DesktopShortcut -Force
    Write-Host "- Da xoa Shortcut Desktop"
}
if (Test-Path $StartMenuShortcut) {
    Remove-Item $StartMenuShortcut -Force
    Write-Host "- Da xoa Shortcut Start Menu"
}
if (Test-Path $LocalInstallDir) {
    Remove-Item $LocalInstallDir -Recurse -Force
    Write-Host "- Da xoa launcher tai $LocalInstallDir"
}

Write-Host "Hoan tat! Du lieu hoc tap va file sao luu .zip cua ban van duoc giu nguyen." -ForegroundColor Green
