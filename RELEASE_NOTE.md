# Release Note — ShopDemo Selenium Automation Testing (`v1.0.0`)

Tài liệu tổng hợp thông tin đóng góp của các thành viên, cấu trúc gói nộp bài và hướng dẫn chạy bộ kiểm thử tự động Selenium WebDriver cho bài cuối kỳ.

---

## 1. Bảng đóng góp của các thành viên

| STT | Họ và tên | MSSV | Nhiệm vụ phụ trách | % Đóng góp |
| --- | --- | --- | --- | --- |
| 1 | Lý Thị Hoa | 3120223062 | Viết bộ test scripts Selenium (`tests/test_cart.py`) | 36% |
| 2 | Trần Anh Pha | 3120223148 | Xây dựng giao diện web mẫu (`web/`), viết `README.md` và `RELEASE_NOTE.md` | 32% |
| 3 | Nguyễn Hồ Tường Vy | 3120223241 | Chuẩn bị dữ liệu kiểm thử (`data/test_cart_data.csv`) | 32% |
| **Tổng** | | | | **100%** |

---

## 2. Cấu trúc gói nộp bài

```text
test-login/
├── tests/                      # 1/ Test scripts (Selenium WebDriver - Python)
│   └── test_cart.py            # Bộ kiểm thử chức năng Giỏ hàng (TC01–TC08)
├── data/                       # 2/ Data test
│   └── test_cart_data.csv      # Dữ liệu đầu vào & kết quả kỳ vọng cho giỏ hàng
├── results/                    # Kết quả kiểm thử đã ghi nhận
│   └── test_cart_results.csv   # Báo cáo kết quả chạy bộ kiểm thử giỏ hàng
├── web/                        # Ứng dụng web mẫu (System Under Test)
│   ├── login.html
│   ├── dashboard.html
│   └── styles.css
├── index.html                  # Chuyển hướng sang web/login.html cho GitHub Pages
├── RELEASE_NOTE.md             # 3/ Release note (% đóng góp + hướng dẫn chạy)
├── README.md                   # Tổng quan dự án
└── requirements.txt            # Khai báo thư viện Python (selenium)
```

---

## 3. Hướng dẫn cài đặt & chạy test scripts

### Yêu cầu môi trường
- **Python** (khuyến nghị bản 3.10 trở lên)
- **Google Chrome** phiên bản mới nhất *(Selenium WebDriver 4 tự động tải ChromeDriver tương thích)*
- **Kết nối Internet** *(bộ test mặc định chạy trực tiếp trên GitHub Pages: `https://hoa040.github.io/test-login/`)*

---

### Bước 1: Mở thư mục dự án
Mở terminal (PowerShell / Command Prompt / Terminal) tại thư mục gốc `test-login/`.

Kiểm tra Python đã được cài:
```bash
python --version
```

---

### Bước 2: Cài đặt thư viện & chạy bộ kiểm thử (`TC01`–`TC08`)

#### Cách A: Dùng `pip` (Python thông thường)
1. Cài đặt thư viện `selenium`:
   ```bash
   pip install -r requirements.txt
   ```
2. Chạy bộ kiểm thử:
   ```bash
   python tests/test_cart.py
   ```

#### Cách B: Dùng `uv` *(khuyên dùng nếu Python được quản lý bởi `uv`)*
1. Tạo môi trường ảo `.venv` và cài đặt thư viện:
   ```bash
   uv venv
   uv pip install -r requirements.txt
   ```
2. Chạy bộ kiểm thử:
   ```bash
   uv run tests/test_cart.py
   ```

*(Hoặc chạy nhanh **1 dòng** không cần tạo `.venv` thủ công:)*
```bash
uv run --with selenium tests/test_cart.py
```

---

### Bước 3: Các tùy chọn chạy bổ sung
- **Chạy ẩn (không mở cửa sổ Chrome):**
  ```bash
  python tests/test_cart.py --headless
  # hoặc với uv:
  uv run tests/test_cart.py --headless
  ```
- **Chạy trên URL khác (ví dụ Live Server local):**
  ```bash
  python tests/test_cart.py --url http://127.0.0.1:5500/web/login.html
  # hoặc với uv:
  uv run tests/test_cart.py --url http://127.0.0.1:5500/web/login.html
  ```

---

### Bước 4: Xem kết quả kiểm thử
- **Trên terminal:** mỗi test case (`TC01`–`TC08`) sẽ in `[PASS]` hoặc `[FAIL]`, cuối cùng là dòng tổng kết `Results: X passed, Y failed (Z total)`.
- **File báo cáo:** kết quả chi tiết (kỳ vọng vs thực tế) được tự động ghi đè vào `results/test_cart_results.csv` ngay cả khi có test case thất bại.

---

### Lưu ý khi gặp lỗi thường gặp
- **`ModuleNotFoundError: No module named 'selenium'`**: bạn chưa cài thư viện vào đúng môi trường Python đang chạy. Nếu dùng `uv`, hãy chạy qua `uv run tests/test_cart.py` (hoặc `uv run --with selenium tests/test_cart.py`) thay vì `python tests/test_cart.py`.
- **`error: This Python installation is managed by uv and should not be modified`**: không dùng `uv pip install --system`; hãy chạy `uv venv` rồi `uv pip install -r requirements.txt`.
- **Không truy cập được URL kiểm thử**: kiểm tra lại kết nối Internet hoặc mở thử https://hoa040.github.io/test-login/ trên trình duyệt trước khi chạy test.
