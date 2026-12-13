# Tạo & Phát hành bộ cài Windows (.exe) qua Docker

## Cách 1: Build `.exe` tự động bằng Docker (khuyên dùng)
Chạy lệnh sau tại thư mục gốc dự án:
```bash
docker compose --profile build-exe run --rm --build exe-builder
```
Sau khi chạy xong, tệp `LumenStudy-Setup-<version>.exe` và `latest.json` sẽ tự động xuất hiện trong thư mục `./releases/`.

Để phát hành bản mới (ví dụ `1.5.0`), chạy:
```bash
APP_LATEST_VERSION=1.5.0 docker compose --profile build-exe run --rm --build exe-builder
docker compose up -d
```

## Cách 2: Build `.exe` trực tiếp trên máy Windows (có Node.js)
```bash
npm install
npm run build:exe
```
Bộ cài `.exe` và `latest.json` sẽ được xuất vào `./releases/`.

## Cách 3: Tự chép file `.exe` thủ công
Đặt tệp `.exe` (ví dụ `LumenStudy-Setup-1.5.0.exe`) vào `./releases/` cùng file `latest.json` (tuỳ chọn):
```json
{
  "version": "1.5.0",
  "exeFile": "LumenStudy-Setup-1.5.0.exe",
  "notes": "Cập nhật hiệu năng và bổ sung tính năng mới. Dữ liệu học tập của bạn được giữ nguyên 100%."
}
```
Khi chạy `docker compose up -d`, người dùng mở LumenStudy sẽ nhận được thông báo cập nhật và tải file `.exe` mà vẫn giữ toàn bộ dữ liệu (`deleteAppDataOnUninstall: false`).
