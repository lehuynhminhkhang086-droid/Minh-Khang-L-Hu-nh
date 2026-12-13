# Bộ Script Node.js & Terminal cho LumenStudy

## 1. File thiết lập & build app (`scripts/setup-app.mjs`)
Cài đặt gói phụ thuộc, tạo `.env`, và build ứng dụng:
```bash
npm run setup:app
```
Thiết lập kèm đóng gói file `.exe` và tạo Shortcut một lượt:
```bash
npm run setup:all
```

## 2. File tạo bộ cài Windows `.exe` (`scripts/build-exe.mjs`)
Xuất bộ cài `LumenStudy-Setup-<version>.exe` vào thư mục `./releases`:
```bash
npm run build:exe
```

## 3. File tạo Shortcut màn hình & Start Menu (`scripts/create-shortcut.mjs`)
Tạo biểu tượng LumenStudy trên Desktop và Start Menu (tự nhận file đã cài, Electron, hoặc mở chế độ App Mode `http://localhost:3000`):
```bash
npm run shortcut
```
Tuỳ chỉnh địa chỉ nếu chạy qua Docker/domain riêng:
```bash
node scripts/create-shortcut.mjs --url http://localhost:3000
```
