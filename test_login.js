const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const path = require('path');

// Đường dẫn tuyệt đối đến file login.html
const fileUrl = 'file:///' + path.resolve(__dirname, 'web/login.html').replace(/\\/g, '/');

// Danh sách các Test Case
const testCases = [
  {
    id: 'TC01',
    name: 'Đăng nhập thành công với tài khoản hợp lệ',
    username: 'admin',
    password: '123456',
    expectedType: 'redirect',
    expectedUrlPart: 'dashboard.html'
  },
  {
    id: 'TC02',
    name: 'Để trống cả Tên đăng nhập và Mật khẩu',
    username: '',
    password: '',
    expectedType: 'error',
    expectedMessage: 'Vui lòng nhập tên đăng nhập và mật khẩu.'
  },
  {
    id: 'TC03',
    name: 'Để trống Tên đăng nhập',
    username: '',
    password: '123456',
    expectedType: 'error',
    expectedMessage: 'Vui lòng nhập tên đăng nhập.'
  },
  {
    id: 'TC04',
    name: 'Để trống Mật khẩu',
    username: 'admin',
    password: '',
    expectedType: 'error',
    expectedMessage: 'Vui lòng nhập mật khẩu.'
  },
  {
    id: 'TC05',
    name: 'Tài khoản chưa đăng ký / không tồn tại trong hệ thống',
    username: 'user_chua_dang_ky',
    password: 'password123',
    expectedType: 'error',
    expectedMessage: 'Tên đăng nhập hoặc mật khẩu không đúng.'
  },
  {
    id: 'TC06',
    name: 'Tài khoản đã đăng ký nhưng nhập sai mật khẩu',
    username: 'admin',
    password: 'wrong_password',
    expectedType: 'error',
    expectedMessage: 'Tên đăng nhập hoặc mật khẩu không đúng.'
  }
];

async function runTests() {
  console.log('====================================================');
  console.log(' BẮT ĐẦU CHẠY KIỂM THỬ TỰ ĐỘNG CHỨC NĂNG ĐĂNG NHẬP');
  console.log(' Công nghệ: Selenium WebDriver (JavaScript / Node.js)');
  console.log('====================================================\n');

  // Khởi tạo trình duyệt Chrome
  const options = new chrome.Options();
  // Bỏ comment dòng dưới nếu muốn chạy ngầm (không hiện cửa sổ browser):
  // options.addArguments('--headless=new');

  let driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  let passedCount = 0;
  let failedCount = 0;

  try {
    for (const tc of testCases) {
      console.log(`▶ Đang thực thi [${tc.id}]: ${tc.name}...`);
      await driver.get(fileUrl);

      // Tìm các thành phần trên trang theo ID
      const usernameInput = await driver.findElement(By.id('username'));
      const passwordInput = await driver.findElement(By.id('password'));
      const loginButton = await driver.findElement(By.id('login-btn'));

      // Xóa dữ liệu cũ nếu có
      await usernameInput.clear();
      await passwordInput.clear();

      // Nhập dữ liệu test case
      if (tc.username) await usernameInput.sendKeys(tc.username);
      if (tc.password) await passwordInput.sendKeys(tc.password);

      // Bấm nút Đăng nhập
      await loginButton.click();

      // Đợi phản hồi xử lý (khoảng 800ms)
      await driver.sleep(800);

      // Kiểm tra kết quả thực tế với kết quả mong đợi
      if (tc.expectedType === 'redirect') {
        const currentUrl = await driver.getCurrentUrl();
        if (currentUrl.includes(tc.expectedUrlPart)) {
          console.log(`   ✔ KẾT QUẢ: PASSED (Đã chuyển hướng tới: ${currentUrl})\n`);
          passedCount++;
        } else {
          console.log(`   ❌ KẾT QUẢ: FAILED (Mong đợi URL chứa "${tc.expectedUrlPart}", nhưng URL thực tế là "${currentUrl}")\n`);
          failedCount++;
        }
      } else if (tc.expectedType === 'error') {
        const errorBanner = await driver.findElement(By.id('error-message'));
        const isHidden = await errorBanner.getAttribute('hidden');
        const errorText = await errorBanner.getText();

        if (isHidden === null && errorText.trim() === tc.expectedMessage) {
          console.log(`   ✔ KẾT QUẢ: PASSED (Hiển thị đúng lỗi: "${errorText}")\n`);
          passedCount++;
        } else {
          console.log(`   ❌ KẾT QUẢ: FAILED (Mong đợi lỗi: "${tc.expectedMessage}", thực tế: "${errorText}")\n`);
          failedCount++;
        }
      }
    }

    // Kiểm tra Test Case 07: Kiểm tra nút Ẩn/Hiện mật khẩu
    console.log(`▶ Đang thực thi [TC07]: Kiểm tra tính năng Hiện / Ẩn mật khẩu...`);
    await driver.get(fileUrl);
    const passwordInput = await driver.findElement(By.id('password'));
    const toggleBtn = await driver.findElement(By.id('toggle-password'));

    await passwordInput.sendKeys('secret123');
    let inputTypeInitial = await passwordInput.getAttribute('type');

    // Bấm nút Hiện
    await toggleBtn.click();
    await driver.sleep(300);
    let inputTypeAfterToggle = await passwordInput.getAttribute('type');

    if (inputTypeInitial === 'password' && inputTypeAfterToggle === 'text') {
      console.log(`   ✔ KẾT QUẢ: PASSED (Đã chuyển loại input từ password sang text thành công)\n`);
      passedCount++;
    } else {
      console.log(`   ❌ KẾT QUẢ: FAILED (Type ban đầu: ${inputTypeInitial}, sau khi bấm: ${inputTypeAfterToggle})\n`);
      failedCount++;
    }

  } catch (error) {
    console.error('Lỗi trong quá trình chạy kiểm thử:', error);
  } finally {
    await driver.quit();
  }

  console.log('====================================================');
  console.log(` TỔNG KẾT KẾT QUẢ:`);
  console.log(` - Tổng số Test Case : ${passedCount + failedCount}`);
  console.log(` - Thành công (Pass) : ${passedCount}`);
  console.log(` - Thất bại   (Fail) : ${failedCount}`);
  console.log('====================================================');
}

runTests();
