const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const path = require('path');

const LOGIN_PAGE_URL = 'file:///' + path.resolve(__dirname, '../web/login.html').replace(/\\/g, '/');
const WAIT_TIMEOUT_MS = 5000;

const SELECTORS = {
  username: By.id('username'),
  password: By.id('password'),
  loginBtn: By.id('login-btn'),
  errorBanner: By.id('error-message'),
  togglePasswordBtn: By.id('toggle-password'),
};

const LOGIN_TEST_CASES = [
  {
    id: 'TC01',
    name: 'Đăng nhập thành công với tài khoản hợp lệ',
    username: 'admin',
    password: '123456',
    expectedType: 'redirect',
    expectedUrlPart: 'dashboard.html',
  },
  {
    id: 'TC02',
    name: 'Để trống cả Tên đăng nhập và Mật khẩu',
    username: '',
    password: '',
    expectedType: 'error',
    expectedMessage: 'Vui lòng nhập tên đăng nhập và mật khẩu.',
  },
  {
    id: 'TC03',
    name: 'Để trống Tên đăng nhập',
    username: '',
    password: '123456',
    expectedType: 'error',
    expectedMessage: 'Vui lòng nhập tên đăng nhập.',
  },
  {
    id: 'TC04',
    name: 'Để trống Mật khẩu',
    username: 'admin',
    password: '',
    expectedType: 'error',
    expectedMessage: 'Vui lòng nhập mật khẩu.',
  },
  {
    id: 'TC05',
    name: 'Tài khoản chưa đăng ký / không tồn tại trong hệ thống',
    username: 'user_chua_dang_ky',
    password: 'password123',
    expectedType: 'error',
    expectedMessage: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  },
  {
    id: 'TC06',
    name: 'Tài khoản đã đăng ký nhưng nhập sai mật khẩu',
    username: 'admin',
    password: 'wrong_password',
    expectedType: 'error',
    expectedMessage: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  },
];

async function createDriver({ headless = false } = {}) {
  const options = new chrome.Options();
  if (headless) {
    options.addArguments('--headless=new');
  }
  return new Builder().forBrowser('chrome').setChromeOptions(options).build();
}

async function submitLoginForm(driver, username, password) {
  const usernameInput = await driver.findElement(SELECTORS.username);
  const passwordInput = await driver.findElement(SELECTORS.password);
  const loginButton = await driver.findElement(SELECTORS.loginBtn);

  await usernameInput.clear();
  await passwordInput.clear();

  if (username) await usernameInput.sendKeys(username);
  if (password) await passwordInput.sendKeys(password);

  await loginButton.click();
}

async function verifyRedirect(driver, testCase) {
  try {
    await driver.wait(until.urlContains(testCase.expectedUrlPart), WAIT_TIMEOUT_MS);
    console.log(`[PASS] ${testCase.id}: ${testCase.name}`);
    return true;
  } catch {
    const currentUrl = await driver.getCurrentUrl();
    console.error(`[FAIL] ${testCase.id}: ${testCase.name} (expected URL containing "${testCase.expectedUrlPart}", got "${currentUrl}")`);
    return false;
  }
}

async function verifyErrorMessage(driver, testCase) {
  const errorBanner = await driver.findElement(SELECTORS.errorBanner);
  await driver.wait(until.elementIsVisible(errorBanner), WAIT_TIMEOUT_MS);

  const actualMessage = (await errorBanner.getText()).trim();
  if (actualMessage === testCase.expectedMessage) {
    console.log(`[PASS] ${testCase.id}: ${testCase.name}`);
    return true;
  }

  console.error(`[FAIL] ${testCase.id}: ${testCase.name} (expected "${testCase.expectedMessage}", got "${actualMessage}")`);
  return false;
}

async function runLoginTestCase(driver, testCase) {
  await driver.get(LOGIN_PAGE_URL);
  await submitLoginForm(driver, testCase.username, testCase.password);

  if (testCase.expectedType === 'redirect') {
    return verifyRedirect(driver, testCase);
  }
  return verifyErrorMessage(driver, testCase);
}

async function runTogglePasswordTestCase(driver) {
  const name = 'TC07: Kiểm tra tính năng Hiện / Ẩn mật khẩu';
  await driver.get(LOGIN_PAGE_URL);

  const passwordInput = await driver.findElement(SELECTORS.password);
  const toggleBtn = await driver.findElement(SELECTORS.togglePasswordBtn);

  await passwordInput.sendKeys('secret123');
  const typeInitial = await passwordInput.getAttribute('type');

  await toggleBtn.click();
  const typeAfterShow = await passwordInput.getAttribute('type');

  await toggleBtn.click();
  const typeAfterHide = await passwordInput.getAttribute('type');

  if (typeInitial === 'password' && typeAfterShow === 'text' && typeAfterHide === 'password') {
    console.log(`[PASS] ${name}`);
    return true;
  }

  console.error(`[FAIL] ${name} (initial=${typeInitial}, show=${typeAfterShow}, hide=${typeAfterHide})`);
  return false;
}

function printSummary(passed, failed) {
  console.log(`\nResults: ${passed} passed, ${failed} failed (${passed + failed} total)`);
}

async function runTests() {
  console.log('Running login tests...\n');

  const driver = await createDriver({ headless: false });
  let passedCount = 0;
  let failedCount = 0;

  try {
    for (const testCase of LOGIN_TEST_CASES) {
      const passed = await runLoginTestCase(driver, testCase);
      if (passed) passedCount++;
      else failedCount++;
    }

    const togglePassed = await runTogglePasswordTestCase(driver);
    if (togglePassed) passedCount++;
    else failedCount++;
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
