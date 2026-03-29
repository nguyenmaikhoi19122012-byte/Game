# 🎮 Game Học Tập - Cử Chỉ Tay

Trò chơi giáo dục tương tác sử dụng **AI nhận diện cử chỉ** (nghiêng đầu & chỉ tay) để trả lời câu hỏi trắc nghiệm. Xây dựng bằng HTML/CSS/JavaScript thuần, không cần backend.

## ✨ Tính năng

### 🤔 Game Nghiêng Đầu (Đúng/Sai)
- Nhận diện đầu qua **MediaPipe FaceMesh**
- Nghiêng trái → SAI, nghiêng phải → ĐÚNG
- Giữ tư thế 2 giây để xác nhận

### 👆 Game Chỉ Tay (4 Đáp Án A/B/C/D)
- Nhận diện tay qua **MediaPipe Hands**
- 4 góc màn hình tương ứng 4 đáp án
- Skeleton tay cyan + laser pointer trực quan

### ⚙️ Admin Dashboard
- Quản lý kho câu hỏi (thêm/sửa/xóa, filter)
- Biểu đồ thống kê người chơi theo tuần
- Cài đặt độ nhạy camera, thời gian xác nhận, âm thanh

## 🚀 Cách chạy

```bash
# Dùng http-server (Node.js)
npx serve .

# Hoặc Python
python -m http.server 5500
```

> ⚠️ **Cần chạy qua localhost** — camera không hoạt động qua `file://`

## 🗂️ Cấu trúc

```
├── index.html              # Trang chủ
├── css/                    # Styles
├── js/                     # Logic game + data
└── pages/
    ├── head-game.html      # Game nghiêng đầu
    ├── hand-guide.html     # Hướng dẫn chỉ tay
    ├── hand-game.html      # Game chỉ tay
    ├── result.html         # Kết quả
    └── admin/              # Admin Dashboard
```

## 🛠️ Công nghệ

| Công nghệ | Mục đích |
|---|---|
| MediaPipe FaceMesh | Nhận diện nghiêng đầu |
| MediaPipe Hands | Nhận diện cử chỉ tay |
| Chart.js | Biểu đồ admin |
| localStorage | Lưu câu hỏi & cấu hình |
| Web Audio API | Âm thanh trong game |

## 📝 License

MIT License - Tự do sử dụng cho mục đích giáo dục.
