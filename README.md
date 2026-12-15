# ShopDemo — Selenium Automation Testing

Dự án bài cuối kỳ tự động hóa kiểm thử giao diện web (Giỏ hàng) bằng **Selenium WebDriver** trên **Python** và Google Chrome.

- **Web chạy kiểm thử (GitHub Pages):** https://hoa040.github.io/test-login/

## Cấu trúc thư mục

```text
test-login/
├── index.html                  # Chuyển hướng sang web/login.html cho GitHub Pages
├── web/                        # Giao diện web mẫu (login.html, dashboard.html, styles.css)
├── tests/                      # Test script Selenium chính (test_cart.py, shopdemo_cart.side)
├── data/                       # Dữ liệu kiểm thử (test_cart_data.csv)
├── results/                    # Kết quả kiểm thử (test_cart_results.csv)
├── archive/                    # Lưu trữ script cũ (test_login.js, test_cart.js)
├── requirements.txt            # Khai báo thư viện Python (selenium)
├── RELEASE_NOTE.md             # % đóng góp thành viên & hướng dẫn chạy chi tiết
└── .gitignore
```

## Chạy nhanh kiểm thử

```bash
uv venv
uv pip install -r requirements.txt
uv run tests/test_cart.py
```

Hoặc chạy ẩn (`--headless`) / đổi URL kiểm thử khác:

```bash
uv run tests/test_cart.py --headless
uv run tests/test_cart.py --url <url-khac>
```

Xem chi tiết bảng đóng góp thành viên và hướng dẫn đầy đủ tại [RELEASE_NOTE.md](./RELEASE_NOTE.md).
