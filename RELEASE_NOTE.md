# Release Note — ShopDemo Selenium Automation Testing (`v1.0.0`)

Tài liệu tổng hợp thông tin đóng góp của các thành viên, cấu trúc gói nộp bài và hướng dẫn chạy bộ kiểm thử tự động Selenium WebDriver cho bài cuối kỳ.

---

## 1. Bảng đóng góp của các thành viên

| STT | Họ và tên | MSSV | Nhiệm vụ phụ trách | % Đóng góp |
| --- | --- | --- | --- | --- |
| 1 | Lý Thị Hoa | 3120223062 | Viết bộ test scripts Selenium (`tests/test_login.js`, `tests/test_cart.js`) | 36% |
| 2 | Trần Anh Pha | 3120223148 | Xây dựng giao diện web mẫu (`web/`), viết `README.md` và `RELEASE_NOTE.md` | 32% |
| 3 | Nguyễn Hồ Tường Vy | 3120223241 | Chuẩn bị dữ liệu kiểm thử (`data/test_cart_data.csv`) | 32% |
| **Tổng** | | | | **100%** |

---

## 2. Cấu trúc gói nộp bài

```text
test-login/
├── tests/                      # 1/ Test scripts (Selenium WebDriver)
│   ├── test_login.js           # Bộ kiểm thử chức năng Đăng nhập (TC01–TC07)
│   └── test_cart.js            # Bộ kiểm thử chức năng Giỏ hàng (TC01–TC08)
├── data/                       # 2/ Data test
│   └── test_cart_data.csv      # Dữ liệu đầu vào & kết quả kỳ vọng cho giỏ hàng
├── results/                    # Kết quả kiểm thử đã ghi nhận
│   └── test_cart_results.csv   # Báo cáo kết quả chạy bộ kiểm thử giỏ hàng
├── web/                        # Ứng dụng web mẫu (System Under Test)
│   ├── login.html
│   ├── dashboard.html
│   └── styles.css
├── RELEASE_NOTE.md             # 3/ Release note (% đóng góp + hướng dẫn chạy)
├── README.md                   # Tổng quan dự án
└── package.json                # Khai báo thư viện & npm scripts
```

---

## 3. Hướng dẫn cài đặt & chạy test scripts

### Yêu cầu môi trường
- **Node.js** (khuyến nghị bản LTS v18 trở lên)
- **Google Chrome** phiên bản mới nhất (Selenium WebDriver 4 tự động quản lý ChromeDriver tương thích)

### Các bước thực hiện

1. **Mở thư mục dự án** trong terminal (PowerShell / Command Prompt / Terminal).
2. **Cài đặt thư viện phụ thuộc:**
   ```bash
   npm install
   ```
3. **Chạy từng bộ kiểm thử:**
   - Chạy kiểm thử chức năng Đăng nhập (`TC01`–`TC07`):
     ```bash
     npm run test:login
     ```
   - Chạy kiểm thử chức năng Giỏ hàng (`TC01`–`TC08`):
     ```bash
     npm run test:cart
     ```
4. **Chạy toàn bộ các bộ kiểm thử:**
   ```bash
   npm test
   ```
