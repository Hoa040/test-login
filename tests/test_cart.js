const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const path = require('path');

const LOGIN_PAGE_URL = 'file:///' + path.resolve(__dirname, '../web/login.html').replace(/\\/g, '/');
const WAIT_TIMEOUT_MS = 5000;
const DRAWER_ANIMATION_MS = 300;

const SELECTORS = {
  username: By.id('username'),
  password: By.id('password'),
  loginBtn: By.id('login-btn'),
  addToCartBtn: By.css('.add-to-cart-btn'),
  cartBtn: By.css('.cart-btn'),
  cartBadge: By.css('.cart-badge'),
  cartDialog: By.id('cart-dialog'),
  closeCartBtn: By.id('close-cart-btn'),
  cartItems: By.css('#cart-items .cart-item'),
  qtyIncrease: By.css('.qty-increase'),
  qtyDecrease: By.css('.qty-decrease'),
  itemQty: By.css('.item-qty'),
  removeItemBtn: By.css('.remove-item-btn'),
  cartTotal: By.id('cart-total'),
  cartEmpty: By.id('cart-empty'),
};

async function createDriver({ headless = false } = {}) {
  const options = new chrome.Options();
  options.addArguments('--start-maximized');
  if (headless) {
    options.addArguments('--headless=new', '--window-size=1440,900');
  }
  return new Builder().forBrowser('chrome').setChromeOptions(options).build();
}

async function loginToDashboard(driver) {
  await driver.get(LOGIN_PAGE_URL);
  await driver.findElement(SELECTORS.username).sendKeys('admin');
  await driver.findElement(SELECTORS.password).sendKeys('123456');
  await driver.findElement(SELECTORS.loginBtn).click();
  await driver.wait(until.urlContains('dashboard.html'), WAIT_TIMEOUT_MS);
}

async function resetCart(driver) {
  await driver.executeScript("localStorage.removeItem('shopdemo_cart');");
  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(SELECTORS.addToCartBtn), WAIT_TIMEOUT_MS);
}

async function getBadgeText(driver) {
  return (await driver.findElement(SELECTORS.cartBadge).getText()).trim();
}

async function scrollAndClick(driver, element) {
  await driver.executeScript(
    "arguments[0].scrollIntoView({ block: 'center', behavior: 'instant' });",
    element
  );
  await driver.wait(until.elementIsVisible(element), WAIT_TIMEOUT_MS);
  await element.click();
}

async function openCart(driver) {
  await driver.findElement(SELECTORS.cartBtn).click();
  const dialog = await driver.findElement(SELECTORS.cartDialog);
  await driver.wait(until.elementIsVisible(dialog), WAIT_TIMEOUT_MS);
  await driver.sleep(DRAWER_ANIMATION_MS);
}

async function closeCart(driver) {
  await driver.findElement(SELECTORS.closeCartBtn).click();
  await driver.sleep(DRAWER_ANIMATION_MS);
}

function report(id, name, passed, detail = '') {
  if (passed) {
    console.log(`[PASS] ${id}: ${name}`);
    return true;
  }
  console.error(`[FAIL] ${id}: ${name}${detail ? ` (${detail})` : ''}`);
  return false;
}

async function testAddSingleProduct(driver) {
  const id = 'TC01';
  const name = 'Thêm 1 sản phẩm vào giỏ hàng';
  await resetCart(driver);

  const buttons = await driver.findElements(SELECTORS.addToCartBtn);
  await scrollAndClick(driver, buttons[0]);

  const badge = await getBadgeText(driver);
  return report(id, name, badge === '1', `expected badge "1", got "${badge}"`);
}

async function testStackSameProduct(driver) {
  const id = 'TC02';
  const name = 'Thêm nhiều lần cùng 1 sản phẩm (cộng dồn số lượng)';
  await resetCart(driver);

  const buttons = await driver.findElements(SELECTORS.addToCartBtn);
  await scrollAndClick(driver, buttons[0]);
  await scrollAndClick(driver, buttons[0]);

  const badge = await getBadgeText(driver);
  await openCart(driver);

  const rows = await driver.findElements(SELECTORS.cartItems);
  const qty = rows.length > 0 ? (await rows[0].findElement(SELECTORS.itemQty).getText()).trim() : '';
  await closeCart(driver);

  const passed = badge === '2' && rows.length === 1 && qty === '2';
  return report(id, name, passed, `badge="${badge}", rows=${rows.length}, qty="${qty}"`);
}

async function testAddMultipleProducts(driver) {
  const id = 'TC03';
  const name = 'Thêm nhiều sản phẩm khác nhau';
  await resetCart(driver);

  const buttons = await driver.findElements(SELECTORS.addToCartBtn);
  await scrollAndClick(driver, buttons[0]);
  await scrollAndClick(driver, buttons[1]);

  const badge = await getBadgeText(driver);
  await openCart(driver);
  const rows = await driver.findElements(SELECTORS.cartItems);

  const passed = badge === '2' && rows.length === 2;
  return report(id, name, passed, `badge="${badge}", rows=${rows.length}`);
}

async function testIncreaseQuantity(driver) {
  const id = 'TC04';
  const name = 'Tăng số lượng sản phẩm trong giỏ';

  const rows = await driver.findElements(SELECTORS.cartItems);
  const totalBefore = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();

  await rows[0].findElement(SELECTORS.qtyIncrease).click();

  const qtyAfter = (await rows[0].findElement(SELECTORS.itemQty).getText()).trim();
  const totalAfter = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();

  const passed = qtyAfter === '2' && totalAfter !== totalBefore;
  return report(id, name, passed, `qty="${qtyAfter}", total="${totalBefore}" -> "${totalAfter}"`);
}

async function testDecreaseQuantity(driver) {
  const id = 'TC05';
  const name = 'Giảm số lượng sản phẩm trong giỏ';

  const rows = await driver.findElements(SELECTORS.cartItems);
  const totalBefore = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();

  await rows[0].findElement(SELECTORS.qtyDecrease).click();

  const qtyAfter = (await rows[0].findElement(SELECTORS.itemQty).getText()).trim();
  const totalAfter = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();

  const passed = qtyAfter === '1' && totalAfter !== totalBefore;
  return report(id, name, passed, `qty="${qtyAfter}", total="${totalBefore}" -> "${totalAfter}"`);
}

async function testRemoveItem(driver) {
  const id = 'TC06';
  const name = 'Xóa sản phẩm khỏi giỏ hàng';

  const rows = await driver.findElements(SELECTORS.cartItems);
  await rows[0].findElement(SELECTORS.removeItemBtn).click();

  const rowsAfter = await driver.findElements(SELECTORS.cartItems);
  const badge = await getBadgeText(driver);

  const passed = rowsAfter.length === 1 && badge === '1';
  return report(id, name, passed, `rows=${rowsAfter.length}, badge="${badge}"`);
}

async function testEmptyCartState(driver) {
  const id = 'TC07';
  const name = 'Hiển thị trạng thái giỏ hàng trống';

  const rows = await driver.findElements(SELECTORS.cartItems);
  await rows[0].findElement(SELECTORS.removeItemBtn).click();

  const emptyBanner = await driver.findElement(SELECTORS.cartEmpty);
  const isDisplayed = await emptyBanner.isDisplayed();
  const badge = await getBadgeText(driver);
  await closeCart(driver);

  const passed = isDisplayed && badge === '0';
  return report(id, name, passed, `emptyVisible=${isDisplayed}, badge="${badge}"`);
}

async function testCartPersistenceOnRefresh(driver) {
  const id = 'TC08';
  const name = 'Lưu trạng thái giỏ hàng khi tải lại trang (F5)';
  await resetCart(driver);

  const buttons = await driver.findElements(SELECTORS.addToCartBtn);
  await scrollAndClick(driver, buttons[0]);

  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(SELECTORS.cartBadge), WAIT_TIMEOUT_MS);

  const badge = await getBadgeText(driver);
  return report(id, name, badge === '1', `expected badge "1" after refresh, got "${badge}"`);
}

function printSummary(passed, failed) {
  console.log(`\nResults: ${passed} passed, ${failed} failed (${passed + failed} total)`);
}

async function runTests() {
  console.log('Running cart tests...\n');

  const driver = await createDriver({ headless: false });
  let passedCount = 0;
  let failedCount = 0;

  const testCases = [
    testAddSingleProduct,
    testStackSameProduct,
    testAddMultipleProducts,
    testIncreaseQuantity,
    testDecreaseQuantity,
    testRemoveItem,
    testEmptyCartState,
    testCartPersistenceOnRefresh,
  ];

  try {
    await loginToDashboard(driver);

    for (const runTest of testCases) {
      const passed = await runTest(driver);
      if (passed) passedCount++;
      else failedCount++;
    }
  } catch (error) {
    console.error('Lỗi trong quá trình chạy kiểm thử:', error);
    failedCount++;
  } finally {
    await driver.quit();
  }

  printSummary(passedCount, failedCount);
  if (failedCount > 0) {
    process.exitCode = 1;
  }
}

runTests();
