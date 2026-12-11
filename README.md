# ShopDemo — Selenium Automation Testing

Dự án bài cuối kỳ tự động hóa kiểm thử giao diện web (Đăng nhập & Giỏ hàng) bằng **Selenium WebDriver** trên Node.js và Google Chrome.

## Cấu trúc thư mục

```text
test-login/
├── web/                        # Giao diện web mẫu (login.html, dashboard.html, styles.css)
├── tests/                      # Test script Selenium chính (test_cart.js)
├── data/                       # Dữ liệu kiểm thử (test_cart_data.csv)
├── results/                    # Kết quả kiểm thử (test_cart_results.csv)
├── archive/                    # Lưu trữ script cũ (test_login.js)
├── RELEASE_NOTE.md             # % đóng góp thành viên & hướng dẫn chạy chi tiết
├── package.json
└── .gitignore
```

## Chạy nhanh kiểm thử

```bash
npm install
npm test
```

Hoặc chạy trực tiếp script giỏ hàng / bản lưu trữ đăng nhập:

```bash
npm run test:cart
npm run test:login
```

Xem chi tiết bảng đóng góp thành viên và hướng dẫn đầy đủ tại [RELEASE_NOTE.md](./RELEASE_NOTE.md).
