param(
    [switch]$BuildExe,
    [string]$AppUrl = "http://localhost:3000"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = (Resolve-Path (Join-Path $ScriptDir "..")).Path
$LocalInstallDir = Join-Path $env:LOCALAPPDATA "LumenStudy"
$IconPath = Join-Path $LocalInstallDir "lumenstudy.ico"
$VbsLauncherPath = Join-Path $LocalInstallDir "Launch-LumenStudy.vbs"

function Refresh-SessionPath {
    $machinePath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath"
}

function Ensure-NodeJs {
    if (Get-Command node -ErrorAction SilentlyContinue) {
        $ver = & node -v
        Write-Host "[1/6] Da co Node.js $ver" -ForegroundColor Green
        return
    }

    Write-Host "[1/6] Chua co Node.js. Dang tu dong cai Node.js LTS qua winget..." -ForegroundColor Yellow
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        throw "May chua co Node.js va khong co winget. Vui long tai Node.js LTS tai https://nodejs.org roi chay lai Cai-Dat-LumenStudy.bat."
    }

    & winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
    Refresh-SessionPath

    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        throw "Da cai Node.js xong nhung can mo lai Cai-Dat-LumenStudy.bat de cap nhat bien moi truong PATH."
    }
    Write-Host "[1/6] Cai Node.js thanh cong!" -ForegroundColor Green
}

function New-LumenIcoFromPng {
    param([string]$PngPath, [string]$OutIcoPath)
    if (-not (Test-Path $PngPath)) {
        return
    }

    Add-Type -AssemblyName System.Drawing
    $src = [System.Drawing.Bitmap]::FromFile($PngPath)
    $size = 256
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.DrawImage($src, 0, 0, $size, $size)
    $g.Dispose()
    $src.Dispose()

    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    $pngBytes = $ms.ToArray()
    $ms.Dispose()

    $fs = [System.IO.File]::Create($OutIcoPath)
    $bw = New-Object System.IO.BinaryWriter($fs)
    $bw.Write([uint16]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]1)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write([uint32]$pngBytes.Length)
    $bw.Write([uint32]22)
    $bw.Write($pngBytes)
    $bw.Close()
    $fs.Close()
}

function Find-BrowserExe {
    $candidates = @(
        (Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe"),
        (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
        (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
        (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe")
    )
    foreach ($c in $candidates) {
        if ($c -and (Test-Path $c)) {
            return $c
        }
    }
    return $null
}

function Write-SilentLauncher {
    param([string]$BrowserExe)

    $installedExe = Join-Path $env:LOCALAPPDATA "Programs\LumenStudy\LumenStudy.exe"
    $safeRoot = $RootDir.Replace('"', '""')
    $safeUrl = $AppUrl.Replace('"', '""')
    $safeBrowser = if ($BrowserExe) { $BrowserExe.Replace('"', '""') } else { "" }
    $safeInstalledExe = $installedExe.Replace('"', '""')

    $vbsContent = @"
Option Explicit
Dim shell, fso, http, i, serverReady, browserCmd
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

If fso.FileExists("$safeInstalledExe") Then
    shell.Run Chr(34) & "$safeInstalledExe" & Chr(34), 1, False
    WScript.Quit 0
End If

Function IsServerUp()
    On Error Resume Next
    Set http = CreateObject("WinHttp.WinHttpRequest.5.1")
    http.SetTimeouts 400, 400, 400, 400
    http.Open "GET", "$safeUrl/api/health", False
    http.Send
    If Err.Number = 0 And http.Status = 200 Then
        IsServerUp = True
    Else
        IsServerUp = False
    End If
    Err.Clear
End Function

If Not IsServerUp() Then
    If fso.FileExists("$safeRoot\node_modules\.bin\tsx.cmd") Then
        shell.Run "cmd.exe /c cd /d " & Chr(34) & "$safeRoot" & Chr(34) & " && " & Chr(34) & "$safeRoot\node_modules\.bin\tsx.cmd" & Chr(34) & " server.ts", 0, False
    Else
        shell.Run "cmd.exe /c cd /d " & Chr(34) & "$safeRoot" & Chr(34) & " && npx tsx server.ts", 0, False
    End If
    serverReady = False
    For i = 1 To 45
        WScript.Sleep 350
        If IsServerUp() Then
            serverReady = True
            Exit For
        End If
    Next
End If

browserCmd = "$safeBrowser"
If browserCmd <> "" And fso.FileExists(browserCmd) Then
    shell.Run Chr(34) & browserCmd & Chr(34) & " --app=$safeUrl", 1, False
Else
    shell.Run "$safeUrl", 1, False
End If
"@

    [System.IO.File]::WriteAllText($VbsLauncherPath, $vbsContent, [System.Text.Encoding]::ASCII)
}

function Create-ShortcutFile {
    param([string]$ShortcutPath, [string]$TargetPath, [string]$Arguments, [string]$WorkingDir, [string]$IconLoc)
    $ws = New-Object -ComObject WScript.Shell
    $sc = $ws.CreateShortcut($ShortcutPath)
    $sc.TargetPath = $TargetPath
    if ($Arguments) { $sc.Arguments = $Arguments }
    if ($WorkingDir) { $sc.WorkingDirectory = $WorkingDir }
    if ($IconLoc) { $sc.IconLocation = $IconLoc }
    $sc.Description = "LumenStudy - Khong Gian Hoc Tap Toi Gian"
    $sc.Save()
}

try {
    Set-Location $RootDir

    Ensure-NodeJs

    Write-Host "[2/6] Kiem tra cau hinh .env va cai thu vien..." -ForegroundColor Cyan
    $envPath = Join-Path $RootDir ".env"
    $envExample = Join-Path $RootDir ".env.example"
    if (-not (Test-Path $envPath) -and (Test-Path $envExample)) {
        Copy-Item $envExample $envPath
    }

    & npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install that bai." }

    Write-Host "[3/6] Dang build giao dien ung dung LumenStudy..." -ForegroundColor Cyan
    & npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build that bai." }

    if ($BuildExe) {
        Write-Host "[+] Dang dong goi file cai dat .exe vao releases\..." -ForegroundColor Cyan
        & npm run build:exe
        if ($LASTEXITCODE -ne 0) { throw "Dong goi .exe that bai." }

        $setupExe = Get-ChildItem (Join-Path $RootDir "releases") -Filter "*.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if ($setupExe) {
            Write-Host "[+] Dang mo bo cai $($setupExe.Name)..." -ForegroundColor Green
            Start-Process -FilePath $setupExe.FullName -Wait
        }
    }

    Write-Host "[4/6] Dang tao bieu tuong (icon) va launcher chay ngam..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Force -Path $LocalInstallDir | Out-Null

    $logoPng = Join-Path $RootDir "public\assets\aistudio\image_6a2b3fd0.png"
    if (-not (Test-Path $logoPng)) {
        $logoPng = Join-Path $RootDir "public\pwa-512x512.png"
    }
    New-LumenIcoFromPng -PngPath $logoPng -OutIcoPath $IconPath

    $browserExe = Find-BrowserExe
    Write-SilentLauncher -BrowserExe $browserExe

    Write-Host "[5/6] Dang tao Shortcut ngoai Desktop va Start Menu..." -ForegroundColor Cyan
    $desktopShortcut = Join-Path ([Environment]::GetFolderPath("Desktop")) "LumenStudy.lnk"
    $startMenuShortcut = Join-Path ([Environment]::GetFolderPath("Programs")) "LumenStudy.lnk"

    $installedExe = Join-Path $env:LOCALAPPDATA "Programs\LumenStudy\LumenStudy.exe"
    if (Test-Path $installedExe) {
        $scTarget = $installedExe
        $scArgs = ""
        $scWorkDir = Split-Path $installedExe -Parent
        $scIcon = "$installedExe,0"
    } else {
        $scTarget = Join-Path $env:WINDIR "System32\wscript.exe"
        $scArgs = "`"$VbsLauncherPath`""
        $scWorkDir = $LocalInstallDir
        $scIcon = if (Test-Path $IconPath) { "$IconPath,0" } else { "$browserExe,0" }
    }

    Create-ShortcutFile -ShortcutPath $desktopShortcut -TargetPath $scTarget -Arguments $scArgs -WorkingDir $scWorkDir -IconLoc $scIcon
    Create-ShortcutFile -ShortcutPath $startMenuShortcut -TargetPath $scTarget -Arguments $scArgs -WorkingDir $scWorkDir -IconLoc $scIcon

    Write-Host "[6/6] Cai dat hoan tat! Dang mo LumenStudy..." -ForegroundColor Green
    if ($scArgs) {
        Start-Process -FilePath $scTarget -ArgumentList $scArgs -WorkingDirectory $scWorkDir
    } else {
        Start-Process -FilePath $scTarget -WorkingDirectory $scWorkDir
    }

    Write-Host ""
    Write-Host "Tu bay gio ban chi can bam dup icon LumenStudy ngoai Desktop de mo app ngay!" -ForegroundColor Green
    Start-Sleep -Seconds 2
} catch {
    Write-Host ""
    Write-Host "[Loi] $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
