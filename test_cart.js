const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const path = require('path');

// Đường dẫn tuyệt đối đến trang đăng nhập và trang chủ
const loginUrl = 'file:///' + path.resolve(__dirname, 'web/login.html').replace(/\\/g, '/');

/**
 * Quy ước các Locator sử dụng trên trang dashboard.html cho chức năng Giỏ hàng:
 * - Nút "Thêm vào giỏ" trên từng sản phẩm : .add-to-cart-btn
 * - Nút mở Giỏ hàng trên header           : .cart-btn
 * - Số lượng hiển thị trên icon Giỏ hàng  : .cart-badge
 * - Modal / Popup Giỏ hàng                : #cart-dialog
 * - Danh sách các dòng sản phẩm trong giỏ : #cart-items .cart-item
 * - Nút tăng số lượng (+)                 : .qty-increase
 * - Nút giảm số lượng (-)                 : .qty-decrease
 * - Số lượng của từng dòng                : .item-qty
 * - Nút xóa sản phẩm khỏi giỏ             : .remove-item-btn
 * - Tổng tiền giỏ hàng                    : #cart-total
 * - Thông báo khi giỏ hàng trống          : #cart-empty
 * - Nút đóng modal Giỏ hàng               : #close-cart-btn
 */

async function loginToDashboard(driver) {
  await driver.get(loginUrl);
  await driver.findElement(By.id('username')).sendKeys('admin');
  await driver.findElement(By.id('password')).sendKeys('123456');
  await driver.findElement(By.id('login-btn')).click();
  await driver.wait(until.urlContains('dashboard.html'), 5000);
}

async function resetCartState(driver) {
  await driver.executeScript("localStorage.removeItem('shopdemo_cart');");
  await driver.navigate().refresh();
  await driver.sleep(400);
}

async function runCartTests() {
  console.log('====================================================');
  console.log(' BẮT ĐẦU CHẠY KIỂM THỬ TỰ ĐỘNG CHỨC NĂNG GIỎ HÀNG');
  console.log(' Công nghệ: Selenium WebDriver (JavaScript / Node.js)');
  console.log('====================================================\n');

  const options = new chrome.Options();
  // Bỏ comment dòng dưới nếu muốn chạy ngầm (không hiện cửa sổ trình duyệt):
  // options.addArguments('--headless=new');

  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  let passedCount = 0;
  let failedCount = 0;

  const pass = (tcId, msg) => {
    console.log(`   ✔ KẾT QUẢ [${tcId}]: PASSED (${msg})\n`);
    passedCount++;
  };

  const fail = (tcId, msg) => {
    console.log(`   ❌ KẾT QUẢ [${tcId}]: FAILED (${msg})\n`);
    failedCount++;
  };

  try {
    // Đăng nhập một lần để vào trang dashboard.html
    await loginToDashboard(driver);

    // ---------------------------------------------------------
    // TC01: Thêm 1 sản phẩm vào giỏ hàng
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC01]: Thêm 1 sản phẩm vào giỏ hàng...');
    await resetCartState(driver);
    const addButtons1 = await driver.findElements(By.css('.add-to-cart-btn'));
    await addButtons1[0].click();
    await driver.sleep(300);

    const badge1 = await driver.findElement(By.css('.cart-badge')).getText();
    if (badge1.trim() === '1') {
      pass('TC01', 'Badge giỏ hàng đã tăng lên 1');
    } else {
      fail('TC01', `Mong đợi badge = "1", thực tế = "${badge1}"`);
    }

    // ---------------------------------------------------------
    // TC02: Thêm nhiều lần cùng 1 sản phẩm (cộng dồn số lượng)
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC02]: Thêm nhiều lần cùng 1 sản phẩm...');
    await addButtons1[0].click();
    await driver.sleep(300);

    const badge2 = await driver.findElement(By.css('.cart-badge')).getText();
    await driver.findElement(By.css('.cart-btn')).click();
    await driver.sleep(300);

    const cartRows2 = await driver.findElements(By.css('#cart-items .cart-item'));
    const firstItemQty2 = await cartRows2[0].findElement(By.css('.item-qty')).getText();

    if (badge2.trim() === '2' && cartRows2.length === 1 && firstItemQty2.trim() === '2') {
      pass('TC02', 'Sản phẩm cộng dồn thành 1 dòng với số lượng = 2');
    } else {
      fail('TC02', `Badge="${badge2}", số dòng=${cartRows2.length}, SL="${firstItemQty2}"`);
    }
    await driver.findElement(By.id('close-cart-btn')).click();
    await driver.sleep(200);

    // ---------------------------------------------------------
    // TC03: Thêm nhiều sản phẩm khác nhau
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC03]: Thêm nhiều sản phẩm khác nhau...');
    await resetCartState(driver);
    const addButtons3 = await driver.findElements(By.css('.add-to-cart-btn'));
    await addButtons3[0].click();
    await addButtons3[1].click();
    await driver.sleep(300);

    const badge3 = await driver.findElement(By.css('.cart-badge')).getText();
    await driver.findElement(By.css('.cart-btn')).click();
    await driver.sleep(300);

    const cartRows3 = await driver.findElements(By.css('#cart-items .cart-item'));
    if (badge3.trim() === '2' && cartRows3.length === 2) {
      pass('TC03', 'Giỏ hàng hiển thị đủ 2 sản phẩm khác nhau, badge = 2');
    } else {
      fail('TC03', `Badge="${badge3}", số dòng trong giỏ=${cartRows3.length}`);
    }

    // ---------------------------------------------------------
    // TC04: Tăng số lượng sản phẩm trong giỏ hàng
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC04]: Tăng số lượng sản phẩm trong giỏ...');
    const totalBeforeInc = await driver.findElement(By.id('cart-total')).getText();
    await cartRows3[0].findElement(By.css('.qty-increase')).click();
    await driver.sleep(300);

    const qtyAfterInc = await cartRows3[0].findElement(By.css('.item-qty')).getText();
    const totalAfterInc = await driver.findElement(By.id('cart-total')).getText();

    if (qtyAfterInc.trim() === '2' && totalAfterInc !== totalBeforeInc) {
      pass('TC04', `Số lượng tăng lên 2, tổng tiền cập nhật từ "${totalBeforeInc}" thành "${totalAfterInc}"`);
    } else {
      fail('TC04', `SL="${qtyAfterInc}", tổng tiền trước="${totalBeforeInc}", sau="${totalAfterInc}"`);
    }

    // ---------------------------------------------------------
    // TC05: Giảm số lượng sản phẩm trong giỏ hàng
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC05]: Giảm số lượng sản phẩm trong giỏ...');
    await cartRows3[0].findElement(By.css('.qty-decrease')).click();
    await driver.sleep(300);

    const qtyAfterDec = await cartRows3[0].findElement(By.css('.item-qty')).getText();
    const totalAfterDec = await driver.findElement(By.id('cart-total')).getText();

    if (qtyAfterDec.trim() === '1' && totalAfterDec === totalBeforeInc) {
      pass('TC05', `Số lượng giảm về 1, tổng tiền trở lại "${totalAfterDec}"`);
    } else {
      fail('TC05', `SL="${qtyAfterDec}", tổng tiền sau giảm="${totalAfterDec}"`);
    }

    // ---------------------------------------------------------
    // TC06: Xóa sản phẩm khỏi giỏ hàng
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC06]: Xóa sản phẩm khỏi giỏ hàng...');
    await cartRows3[0].findElement(By.css('.remove-item-btn')).click();
    await driver.sleep(300);

    const cartRowsAfterDel = await driver.findElements(By.css('#cart-items .cart-item'));
    const badgeAfterDel = await driver.findElement(By.css('.cart-badge')).getText();

    if (cartRowsAfterDel.length === 1 && badgeAfterDel.trim() === '1') {
      pass('TC06', 'Đã xóa 1 sản phẩm, trong giỏ còn 1 sản phẩm');
    } else {
      fail('TC06', `Số dòng còn lại=${cartRowsAfterDel.length}, badge="${badgeAfterDel}"`);
    }

    // ---------------------------------------------------------
    // TC07: Hiển thị trạng thái giỏ hàng trống
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC07]: Kiểm tra trạng thái giỏ hàng trống...');
    await cartRowsAfterDel[0].findElement(By.css('.remove-item-btn')).click();
    await driver.sleep(300);

    const emptyBanner = await driver.findElement(By.id('cart-empty'));
    const isEmptyDisplayed = await emptyBanner.isDisplayed();
    const badgeEmpty = await driver.findElement(By.css('.cart-badge')).getText();

    if (isEmptyDisplayed && badgeEmpty.trim() === '0') {
      pass('TC07', 'Hiển thị thông báo giỏ hàng trống và badge về 0');
    } else {
      fail('TC07', `isEmptyDisplayed=${isEmptyDisplayed}, badge="${badgeEmpty}"`);
    }
    await driver.findElement(By.id('close-cart-btn')).click();
    await driver.sleep(200);

    // ---------------------------------------------------------
    // TC08: Lưu trạng thái giỏ hàng khi tải lại trang (F5)
    // ---------------------------------------------------------
    console.log('▶ Đang thực thi [TC08]: Kiểm tra lưu giỏ hàng sau khi tải lại trang (F5)...');
    const addButtons8 = await driver.findElements(By.css('.add-to-cart-btn'));
    await addButtons8[0].click();
    await driver.sleep(300);

    await driver.navigate().refresh();
    await driver.sleep(500);

    const badgeAfterRefresh = await driver.findElement(By.css('.cart-badge')).getText();
    if (badgeAfterRefresh.trim() === '1') {
      pass('TC08', 'Dữ liệu giỏ hàng được giữ nguyên (badge = 1) sau khi F5');
    } else {
      fail('TC08', `Mong đợi badge = "1" sau khi F5, thực tế = "${badgeAfterRefresh}"`);
    }
  } catch (error) {
    console.error('❌ Lỗi trong quá trình chạy kiểm thử:', error.message);
  } finally {
    await driver.quit();
  }

  console.log('====================================================');
  console.log(' TỔNG KẾT KẾT QUẢ:');
  console.log(` - Tổng số Test Case : ${passedCount + failedCount}`);
  console.log(` - Thành công (Pass) : ${passedCount}`);
  console.log(` - Thất bại   (Fail) : ${failedCount}`);
  console.log('====================================================');
}

runCartTests();
