# Bộ Cài Đặt & Script Tự Động cho LumenStudy

## 1. Cài đặt 1-Click trên Windows (Bấm đúp là tự cài & mở app ngay)
- Bấm đúp file **`Cai-Dat-LumenStudy.bat`** ngay tại thư mục gốc dự án.
- Bộ cài sẽ tự động:
  1. Kiểm tra và cài đặt **Node.js LTS** (qua `winget` nếu máy chưa có).
  2. Cài đặt thư viện và build ứng dụng LumenStudy.
  3. Tạo biểu tượng `.ico` từ logo LumenStudy và launcher chạy ngầm (không hiện cửa sổ dòng lệnh đen).
  4. Tạo sẵn **Shortcut LumenStudy** ngoài **Desktop** và **Start Menu** — lần sau chỉ cần bấm vào Shortcut là mở app ngay lập tức.
- Nếu muốn cài kèm đóng gói & chạy trình cài đặt `.exe`, mở terminal chạy:
  ```bat
  Cai-Dat-LumenStudy.bat -BuildExe
  ```

## 2. Đóng gói file cài đặt `.exe` (`Tao-Bo-Cai-EXE.bat`)
Bấm đúp **`Tao-Bo-Cai-EXE.bat`** (hoặc chạy `npm run build:exe`) để đóng gói tệp `LumenStudy-Setup-<version>.exe` vào thư mục `releases/`.

## 3. Gỡ Shortcut (`Go-Cai-Dat-LumenStudy.bat`)
Bấm đúp **`Go-Cai-Dat-LumenStudy.bat`** để gỡ Shortcut & launcher nền (dữ liệu học tập và file sao lưu `.zip` vẫn được giữ nguyên).

## 4. Lệnh Terminal nhanh (`npm run ...`)
- `npm run setup:app`: Thiết lập & build app từ Node.js.
- `npm run shortcut`: Tạo Shortcut Desktop / Start Menu.
- `npm run build:exe`: Xuất file `.exe` vào `releases/`.
- `npm run win:install`: Chạy trình cài Windows từ terminal.
