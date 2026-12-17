import csv
import sys
import time
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_LOGIN_URL = "https://hoa040.github.io/test-login/"
DATA_CSV_PATH = BASE_DIR / "data" / "test_cart_data.csv"
RESULTS_CSV_PATH = BASE_DIR / "results" / "test_cart_results.csv"

WAIT_TIMEOUT_S = 5
DRAWER_ANIMATION_S = 0.4


def read_csv(file_path):
    rows = []
    # utf-8-sig tự bỏ BOM nếu file CSV được lưu từ Excel
    with open(file_path, mode="r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for raw_row in reader:
            clean_row = {}
            has_content = False

            for key, value in raw_row.items():
                clean_key = key.strip()
                clean_value = "" if value is None else value.strip()

                if clean_value != "":
                    has_content = True
                clean_row[clean_key] = clean_value

            if has_content:
                rows.append(clean_row)
    return rows


def write_results_csv(file_path, rows):
    file_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = ["test_id", "scenario", "expected", "actual", "result"]
    with open(file_path, mode="w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def parse_price(text):
    digits = ""
    for ch in str(text or ""):
        if ch.isdigit():
            digits = digits + ch

    if digits == "":
        return 0
    return int(digits)


def find_cached_chrome():
    cache_dir = Path.home() / ".cache" / "selenium"
    chromes = sorted(cache_dir.glob("chrome/**/chrome.exe"))
    drivers = sorted(cache_dir.glob("chromedriver/**/chromedriver.exe"))
    if len(chromes) > 0 and len(drivers) > 0:
        return str(chromes[0]), str(drivers[0])
    return None, None


def create_driver(headless=False):
    options = Options()
    options.add_argument("--start-maximized")
    if headless:
        options.add_argument("--headless=new")
        options.add_argument("--window-size=1440,900")

    chrome_path, driver_path = find_cached_chrome()
    if chrome_path and driver_path:
        options.binary_location = chrome_path
        return webdriver.Chrome(service=Service(executable_path=driver_path), options=options)

    return webdriver.Chrome(options=options)


def login_to_dashboard(driver, login_url):
    driver.get(login_url)
    driver.find_element(By.ID, "username").send_keys("admin")
    driver.find_element(By.ID, "password").send_keys("123456")
    driver.find_element(By.ID, "login-btn").click()
    WebDriverWait(driver, WAIT_TIMEOUT_S).until(EC.url_contains("dashboard.html"))


def reset_cart(driver):    
    driver.execute_script("localStorage.removeItem('shopdemo_cart');")
    driver.refresh()
    WebDriverWait(driver, WAIT_TIMEOUT_S).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, ".add-to-cart-btn"))
    )


def add_product(driver, sku):
    selector = f'.add-to-cart-btn[data-sku="{sku}"]'
    button = driver.find_element(By.CSS_SELECTOR, selector)

    # Cuộn tức thì vào giữa
    driver.execute_script(
        "arguments[0].scrollIntoView({ block: 'center', behavior: 'instant' });",
        button,
    )
    WebDriverWait(driver, WAIT_TIMEOUT_S).until(EC.visibility_of(button))
    button.click()


def open_cart(driver):
    driver.find_element(By.CSS_SELECTOR, ".cart-btn").click()
    dialog = driver.find_element(By.ID, "cart-dialog")
    WebDriverWait(driver, WAIT_TIMEOUT_S).until(EC.visibility_of(dialog))
    time.sleep(DRAWER_ANIMATION_S)


def close_cart(driver):
    driver.find_element(By.ID, "close-cart-btn").click()
    time.sleep(DRAWER_ANIMATION_S)



def run_one_test_case(driver, tc):
    reset_cart(driver)

    skus = []
    for part in tc["product_skus"].split(";"):
        clean_sku = part.strip()
        if clean_sku != "":
            skus.append(clean_sku)

    target_sku = skus[0]
    companion_sku = "SD-02" if target_sku != "SD-02" else "SD-01"

    action = tc["action"]
    total_change = "none"
    total_before = ""
    total_after = ""
    is_refresh_case = False

    # TC01: Thêm 1 SP | TC02: Thêm cùng 1 SP 2 lần | TC03: Thêm 2 SP khác nhau
    if action == "add_single" or action == "add_same_twice" or action == "add_multiple":
        for sku in skus:
            add_product(driver, sku)
        open_cart(driver)

    # TC04: Tăng số lượng sản phẩm trong giỏ
    elif action == "increase_qty":
        add_product(driver, target_sku)
        add_product(driver, companion_sku)
        open_cart(driver)

        total_before = driver.find_element(By.ID, "cart-total").text.strip()
        row = driver.find_element(By.CSS_SELECTOR, f'#cart-items .cart-item[data-sku="{target_sku}"]')
        row.find_element(By.CSS_SELECTOR, ".qty-increase").click()
        total_after = driver.find_element(By.ID, "cart-total").text.strip()

        if parse_price(total_after) > parse_price(total_before):
            total_change = "increase"

    # TC05: Giảm số lượng sản phẩm trong giỏ
    elif action == "decrease_qty":
        add_product(driver, target_sku)
        add_product(driver, target_sku)
        add_product(driver, companion_sku)
        open_cart(driver)

        total_before = driver.find_element(By.ID, "cart-total").text.strip()
        row = driver.find_element(By.CSS_SELECTOR, f'#cart-items .cart-item[data-sku="{target_sku}"]')
        row.find_element(By.CSS_SELECTOR, ".qty-decrease").click()
        total_after = driver.find_element(By.ID, "cart-total").text.strip()

        if parse_price(total_after) < parse_price(total_before):
            total_change = "decrease"

    # TC06: Xóa một sản phẩm khỏi giỏ hàng
    elif action == "remove_item":
        add_product(driver, target_sku)
        add_product(driver, companion_sku)
        open_cart(driver)

        row = driver.find_element(By.CSS_SELECTOR, f'#cart-items .cart-item[data-sku="{target_sku}"]')
        row.find_element(By.CSS_SELECTOR, ".remove-item-btn").click()

    # TC07: Xóa sản phẩm cuối cùng để kiểm tra trạng thái giỏ trống
    elif action == "remove_last_item":
        add_product(driver, target_sku)
        open_cart(driver)

        row = driver.find_element(By.CSS_SELECTOR, f'#cart-items .cart-item[data-sku="{target_sku}"]')
        row.find_element(By.CSS_SELECTOR, ".remove-item-btn").click()

    # TC08: Lưu giỏ hàng sau khi tải lại trang (F5)
    elif action == "refresh_after_add":
        is_refresh_case = True
        for sku in skus:
            add_product(driver, sku)
        driver.refresh()
        WebDriverWait(driver, WAIT_TIMEOUT_S).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, ".cart-badge"))
        )
        open_cart(driver)

    else:
        raise ValueError(f"Không hỗ trợ action: {action}")

    actual_badge = driver.find_element(By.CSS_SELECTOR, ".cart-badge").text.strip()
    actual_rows = len(driver.find_elements(By.CSS_SELECTOR, "#cart-items .cart-item"))

    empty_elements = driver.find_elements(By.ID, "cart-empty")
    if len(empty_elements) > 0 and empty_elements[0].is_displayed():
        actual_empty = "TRUE"
    else:
        actual_empty = "FALSE"

    actual_qty = "N/A"
    if tc["expected_qty"] != "N/A":
        target_rows = driver.find_elements(
            By.CSS_SELECTOR, f'#cart-items .cart-item[data-sku="{target_sku}"]'
        )
        if len(target_rows) > 0:
            actual_qty = target_rows[0].find_element(By.CSS_SELECTOR, ".item-qty").text.strip()
        else:
            actual_qty = "0"

    close_cart(driver)

    actual_persisted = "FALSE"
    if is_refresh_case:
        stored_cart = driver.execute_script("return localStorage.getItem('shopdemo_cart') || '';")
        qty_matches = tc["expected_qty"] == "N/A" or actual_qty == tc["expected_qty"]
        if (
            target_sku in stored_cart
            and actual_badge == tc["expected_badge"]
            and str(actual_rows) == tc["expected_rows"]
            and qty_matches
        ):
            actual_persisted = "TRUE"

    badge_ok = actual_badge == tc["expected_badge"]
    rows_ok = str(actual_rows) == tc["expected_rows"]
    qty_ok = tc["expected_qty"] == "N/A" or actual_qty == tc["expected_qty"]
    empty_ok = actual_empty == tc["expected_empty"]
    persisted_ok = actual_persisted == tc["expected_persisted"]
    total_ok = total_change == tc["expected_total_change"]

    passed = badge_ok and rows_ok and qty_ok and empty_ok and persisted_ok and total_ok

    expected_text = (
        f"badge={tc['expected_badge']}; "
        f"rows={tc['expected_rows']}; "
        f"qty={tc['expected_qty']}; "
        f"empty={tc['expected_empty']}; "
        f"persisted={tc['expected_persisted']}; "
        f"total_change={tc['expected_total_change']}"
    )

    if total_before != "" and total_after != "":
        total_text = f"{total_change} ({total_before} -> {total_after})"
    else:
        total_text = total_change

    actual_text = (
        f"badge={actual_badge}; "
        f"rows={actual_rows}; "
        f"qty={actual_qty}; "
        f"empty={actual_empty}; "
        f"persisted={actual_persisted}; "
        f"total_change={total_text}"
    )

    return passed, expected_text, actual_text


def run_tests():
    headless = "--headless" in sys.argv
    login_url = DEFAULT_LOGIN_URL
    if "--url" in sys.argv:
        idx = sys.argv.index("--url")
        if idx + 1 < len(sys.argv):
            login_url = sys.argv[idx + 1]

    selected_ids = []
    if "--tc" in sys.argv:
        idx = sys.argv.index("--tc") + 1
        while idx < len(sys.argv) and not sys.argv[idx].startswith("--"):
            selected_ids.append(sys.argv[idx].upper())
            idx = idx + 1

    test_cases = read_csv(DATA_CSV_PATH)
    if len(selected_ids) > 0:
        filtered = []
        for tc in test_cases:
            if tc["test_id"].upper() in selected_ids:
                filtered.append(tc)
        test_cases = filtered
        if len(test_cases) == 0:
            print(f"Không tìm thấy test case nào khớp với: {', '.join(selected_ids)}")
            sys.exit(1)

    print(f"Running {len(test_cases)} cart tests from data/test_cart_data.csv...")
    print(f"Target URL: {login_url}\n")

    print("Opening Chrome...")
    driver = create_driver(headless=headless)
    results = []
    passed_count = 0
    failed_count = 0

    try:
        print("Logging in...")
        login_to_dashboard(driver, login_url)

        for tc in test_cases:
            try:
                passed, expected_text, actual_text = run_one_test_case(driver, tc)
                if passed:
                    print(f"[PASS] {tc['test_id']}: {tc['scenario']}")
                    passed_count = passed_count + 1
                    status = "PASS"
                else:
                    print(f"[FAIL] {tc['test_id']}: {tc['scenario']} ({actual_text})")
                    failed_count = failed_count + 1
                    status = "FAIL"

                results.append(
                    {
                        "test_id": tc["test_id"],
                        "scenario": tc["scenario"],
                        "expected": expected_text,
                        "actual": actual_text,
                        "result": status,
                    }
                )
            except Exception as err:
                error_text = f"ERROR: {err}"
                print(f"[FAIL] {tc['test_id']}: {tc['scenario']} ({error_text})")
                failed_count = failed_count + 1
                results.append(
                    {
                        "test_id": tc["test_id"],
                        "scenario": tc["scenario"],
                        "expected": f"badge={tc['expected_badge']}; rows={tc['expected_rows']}",
                        "actual": error_text,
                        "result": "FAIL",
                    }
                )
    except Exception as err:
        print(f"Lỗi trong quá trình chạy kiểm thử: {err}", file=sys.stderr)
        failed_count = failed_count + 1
    finally:
        driver.quit()
        # Ghi báo cáo kể cả khi có case bị fail
        if len(results) > 0:
            write_results_csv(RESULTS_CSV_PATH, results)
            print("Saved results to results/test_cart_results.csv")

    total = passed_count + failed_count
    print(f"\nResults: {passed_count} passed, {failed_count} failed ({total} total)")
    if failed_count > 0:
        sys.exit(1)


if __name__ == "__main__":
    run_tests()
