const fs = require('fs');
const path = require('path');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const LOGIN_PAGE_URL = 'file:///' + path.resolve(__dirname, '../web/login.html').replace(/\\/g, '/');
const DATA_CSV_PATH = path.resolve(__dirname, '../data/test_cart_data.csv');
const RESULTS_CSV_PATH = path.resolve(__dirname, '../results/test_cart_results.csv');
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

function getAddButtonBySku(sku) {
  return By.css('.add-to-cart-btn[data-sku="' + sku + '"]');
}

function getCartRowBySku(sku) {
  return By.css('#cart-items .cart-item[data-sku="' + sku + '"]');
}

function readCsv(filePath) {
  // Bỏ BOM UTF-8 nếu file được lưu từ Excel
  const content = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = content.split(/\r?\n/);

  const nonEmptyLines = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() !== '') {
      nonEmptyLines.push(lines[i]);
    }
  }
  if (nonEmptyLines.length === 0) return [];

  const headers = nonEmptyLines[0].split(',');
  for (let i = 0; i < headers.length; i++) {
    headers[i] = headers[i].trim();
  }

  const records = [];
  for (let i = 1; i < nonEmptyLines.length; i++) {
    const values = nonEmptyLines[i].split(',');
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      const columnName = headers[j];
      const cellValue = values[j] ? values[j].trim() : '';
      row[columnName] = cellValue;
    }
    records.push(row);
  }
  return records;
}

function formatCsvCell(value) {
  const text = String(value || '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

function writeResultsCsv(filePath, rows) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const lines = ['test_id,scenario,expected,actual,result'];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const line = [
      formatCsvCell(row.test_id),
      formatCsvCell(row.scenario),
      formatCsvCell(row.expected),
      formatCsvCell(row.actual),
      formatCsvCell(row.result),
    ].join(',');
    lines.push(line);
  }

  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

async function createDriver(headless) {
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

// Xóa giỏ hàng trước mỗi case để các test chạy độc lập
async function resetCart(driver) {
  await driver.executeScript("localStorage.removeItem('shopdemo_cart');");
  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(SELECTORS.addToCartBtn), WAIT_TIMEOUT_MS);
}

async function scrollAndClick(driver, element) {
  // Cuộn tức thì vào giữa để tránh bị sticky header che hoặc smooth-scroll làm lệch click
  await driver.executeScript(
    "arguments[0].scrollIntoView({ block: 'center', behavior: 'instant' });",
    element
  );
  await driver.wait(until.elementIsVisible(element), WAIT_TIMEOUT_MS);
  await element.click();
}

async function addProduct(driver, sku) {
  const button = await driver.findElement(getAddButtonBySku(sku));
  await scrollAndClick(driver, button);
}

async function openCart(driver) {
  await driver.findElement(SELECTORS.cartBtn).click();
  const dialog = await driver.findElement(SELECTORS.cartDialog);
  await driver.wait(until.elementIsVisible(dialog), WAIT_TIMEOUT_MS);
  // Chờ CSS transition của drawer chạy xong
  await driver.sleep(DRAWER_ANIMATION_MS);
}

async function closeCart(driver) {
  await driver.findElement(SELECTORS.closeCartBtn).click();
  await driver.sleep(DRAWER_ANIMATION_MS);
}

// Tách phần số từ chuỗi tiền kiểu "1.570.000 ₫"
function parsePrice(text) {
  const digits = String(text || '').replace(/[^\d]/g, '');
  if (digits === '') return 0;
  return Number(digits);
}

async function runOneTestCase(driver, tc) {
  await resetCart(driver);

  const skus = tc.product_skus.split(';');
  const targetSku = skus[0].trim();

  let totalChange = 'none';
  let totalBefore = '';
  let totalAfter = '';
  let isRefreshCase = false;

  if (tc.action === 'add_single' || tc.action === 'add_same_twice' || tc.action === 'add_multiple') {
    for (let i = 0; i < skus.length; i++) {
      await addProduct(driver, skus[i].trim());
    }
    await openCart(driver);
  } else if (tc.action === 'increase_qty') {
    // Dựng sẵn giỏ hàng theo precondition trong CSV
    await addProduct(driver, 'SD-01');
    await addProduct(driver, 'SD-02');
    await openCart(driver);

    totalBefore = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();
    const row = await driver.findElement(getCartRowBySku(targetSku));
    await row.findElement(SELECTORS.qtyIncrease).click();
    totalAfter = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();

    if (parsePrice(totalAfter) > parsePrice(totalBefore)) {
      totalChange = 'increase';
    }
  } else if (tc.action === 'decrease_qty') {
    await addProduct(driver, 'SD-01');
    await addProduct(driver, 'SD-01');
    await addProduct(driver, 'SD-02');
    await openCart(driver);

    totalBefore = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();
    const row = await driver.findElement(getCartRowBySku(targetSku));
    await row.findElement(SELECTORS.qtyDecrease).click();
    totalAfter = (await driver.findElement(SELECTORS.cartTotal).getText()).trim();

    if (parsePrice(totalAfter) < parsePrice(totalBefore)) {
      totalChange = 'decrease';
    }
  } else if (tc.action === 'remove_item') {
    await addProduct(driver, 'SD-01');
    await addProduct(driver, 'SD-02');
    await openCart(driver);

    const row = await driver.findElement(getCartRowBySku(targetSku));
    await row.findElement(SELECTORS.removeItemBtn).click();
  } else if (tc.action === 'remove_last_item') {
    await addProduct(driver, targetSku);
    await openCart(driver);

    const row = await driver.findElement(getCartRowBySku(targetSku));
    await row.findElement(SELECTORS.removeItemBtn).click();
  } else if (tc.action === 'refresh_after_add') {
    isRefreshCase = true;
    for (let i = 0; i < skus.length; i++) {
      await addProduct(driver, skus[i].trim());
    }
    await driver.navigate().refresh();
    await driver.wait(until.elementLocated(SELECTORS.cartBadge), WAIT_TIMEOUT_MS);
    await openCart(driver);
  } else {
    throw new Error('Không hỗ trợ action: ' + tc.action);
  }

  const actualBadge = (await driver.findElement(SELECTORS.cartBadge).getText()).trim();
  const actualRows = (await driver.findElements(SELECTORS.cartItems)).length;

  const emptyElements = await driver.findElements(SELECTORS.cartEmpty);
  let actualEmpty = 'FALSE';
  if (emptyElements.length > 0 && (await emptyElements[0].isDisplayed())) {
    actualEmpty = 'TRUE';
  }

  let actualQty = 'N/A';
  if (tc.expected_qty !== 'N/A') {
    const targetRows = await driver.findElements(getCartRowBySku(targetSku));
    if (targetRows.length > 0) {
      actualQty = (await targetRows[0].findElement(SELECTORS.itemQty).getText()).trim();
    } else {
      actualQty = '0';
    }
  }

  await closeCart(driver);

  let actualPersisted = 'FALSE';
  if (isRefreshCase && actualBadge === tc.expected_badge && String(actualRows) === tc.expected_rows) {
    if (tc.expected_qty === 'N/A' || actualQty === tc.expected_qty) {
      actualPersisted = 'TRUE';
    }
  }

  const badgeOk = actualBadge === tc.expected_badge;
  const rowsOk = String(actualRows) === tc.expected_rows;
  const qtyOk = tc.expected_qty === 'N/A' || actualQty === tc.expected_qty;
  const emptyOk = actualEmpty === tc.expected_empty;
  const persistedOk = actualPersisted === tc.expected_persisted;
  const totalOk = totalChange === tc.expected_total_change;

  const passed = badgeOk && rowsOk && qtyOk && emptyOk && persistedOk && totalOk;

  const expectedText =
    'badge=' + tc.expected_badge +
    '; rows=' + tc.expected_rows +
    '; qty=' + tc.expected_qty +
    '; empty=' + tc.expected_empty +
    '; persisted=' + tc.expected_persisted +
    '; total_change=' + tc.expected_total_change;

  let totalText = totalChange;
  if (totalBefore !== '' && totalAfter !== '') {
    totalText = totalChange + ' (' + totalBefore + ' -> ' + totalAfter + ')';
  }

  const actualText =
    'badge=' + actualBadge +
    '; rows=' + actualRows +
    '; qty=' + actualQty +
    '; empty=' + actualEmpty +
    '; persisted=' + actualPersisted +
    '; total_change=' + totalText;

  return { passed: passed, expectedText: expectedText, actualText: actualText };
}

async function runTests() {
  const headless = process.argv.includes('--headless');
  const testCases = readCsv(DATA_CSV_PATH);
  console.log('Running ' + testCases.length + ' cart tests from data/test_cart_data.csv...\n');

  const driver = await createDriver(headless);
  const results = [];
  let passedCount = 0;
  let failedCount = 0;

  try {
    await loginToDashboard(driver);

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      try {
        const res = await runOneTestCase(driver, tc);
        if (res.passed) {
          console.log('[PASS] ' + tc.test_id + ': ' + tc.scenario);
          passedCount++;
          results.push({
            test_id: tc.test_id,
            scenario: tc.scenario,
            expected: res.expectedText,
            actual: res.actualText,
            result: 'PASS',
          });
        } else {
          console.error('[FAIL] ' + tc.test_id + ': ' + tc.scenario + ' (' + res.actualText + ')');
          failedCount++;
          results.push({
            test_id: tc.test_id,
            scenario: tc.scenario,
            expected: res.expectedText,
            actual: res.actualText,
            result: 'FAIL',
          });
        }
      } catch (err) {
        const errorText = 'ERROR: ' + err.message;
        console.error('[FAIL] ' + tc.test_id + ': ' + tc.scenario + ' (' + errorText + ')');
        failedCount++;
        results.push({
          test_id: tc.test_id,
          scenario: tc.scenario,
          expected: 'badge=' + tc.expected_badge + '; rows=' + tc.expected_rows,
          actual: errorText,
          result: 'FAIL',
        });
      }
    }
  } catch (err) {
    console.error('Lỗi trong quá trình chạy kiểm thử:', err);
    failedCount++;
  } finally {
    await driver.quit();
    // Vẫn ghi báo cáo kể cả khi có case bị fail
    if (results.length > 0) {
      writeResultsCsv(RESULTS_CSV_PATH, results);
      console.log('Saved results to results/test_cart_results.csv');
    }
  }

  console.log('\nResults: ' + passedCount + ' passed, ' + failedCount + ' failed (' + (passedCount + failedCount) + ' total)');
  if (failedCount > 0) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  runTests();
}

module.exports = { readCsv, writeResultsCsv, parsePrice };
