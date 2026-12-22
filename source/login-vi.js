// Bổ sung các nhãn mà trang tài khoản vivo còn để tiếng Anh khi chọn vi_VN.
// Chỉ sửa nút văn bản và placeholder khớp sẵn. Không đọc giá trị biểu mẫu.
(() => {
  if (location.origin !== 'https://passport.vivo.com.cn') return;
  const onLogin = () => ['#/login', '#/loginPre'].includes(location.hash.split('?')[0]);

  const labels = [
    ['.toggle-module > span', 'Đăng nhập mã xác minh SMS', 'Mã SMS'],
    ['.toggle-module > span', 'Đăng nhập bằng mật khẩu', 'Mật khẩu'],
    ['.toggle-module > span', '短信验证码登录', 'Mã SMS'],
    ['.toggle-module > span', '密码登录', 'Mật khẩu'],
    ['.login-way-tip', 'Signing in using QR code improves security', 'Đăng nhập an toàn hơn bằng mã QR'],
    ['.os-pc-btn', 'Sign in', 'Đăng nhập'],
    ['.os-pc-btn', '登录', 'Đăng nhập'],
    ['.register-button', 'Create a vivo account', 'Tạo tài khoản vivo'],
    ['.register-button', '注册vivo账号', 'Tạo tài khoản vivo'],
    ['.forget-pwd', 'Forgot password', 'Quên mật khẩu'],
    ['.forget-pwd', '忘记密码', 'Quên mật khẩu'],
    ['.phone-disable', '登录遇到问题', 'Gặp sự cố khi đăng nhập?'],
    ['.phone-disable', 'Vấn đề đăng nhập', 'Gặp sự cố khi đăng nhập?'],
    ['.get > span', '获取验证码', 'Lấy mã'],
    ['.protocol .law', 'vivo账号用户服务协议', 'Thỏa thuận dịch vụ tài khoản vivo'],
    ['.protocol .law', 'Thỏa thuận dịch vụ người dùng tài khoản vivo', 'Thỏa thuận dịch vụ vivo'],
    ['.protocol .law', 'Chính sách quyền riêng tư của Tài khoản vivo', 'Chính sách quyền riêng tư vivo'],
    ['.protocol .and', '和', 'và'],
    ['.protocol .law', 'vivo账号隐私政策', 'Chính sách quyền riêng tư tài khoản vivo']
  ];
  const hints = [
    ['.phone-box', 'Please enter a mobile phone number', 'Nhập số điện thoại'],
    ['.phone-box', '请输入手机号', 'Nhập số điện thoại'],
    ['.pwd-box', 'Please enter a password', 'Nhập mật khẩu'],
    ['.pwd-box', '请输入密码', 'Nhập mật khẩu'],
    ['.code-box', '请输入验证码', 'Nhập mã xác minh']
  ];
  function translate() {
    if (!onLogin()) return;
    const panel = document.querySelector('.layout .toggle-module')?.closest('.layout');
    if (!panel) return;
    for (const [selector, source, target] of labels) {
      for (const el of panel.querySelectorAll(selector)) {
        const text = el.firstChild;
        if (text?.nodeType === Node.TEXT_NODE && text.data.trim().normalize('NFC') === source) {
          text.data = target;
        }
      }
    }
    for (const [box, source, target] of hints) {
      panel.querySelector(`${box} input[placeholder="${source}"]`)?.setAttribute('placeholder', target);
    }
  }
  window.addEventListener('DOMContentLoaded', () => {
    // Vue thay hẳn #app khi dựng trang, nên theo dõi phần thân tài liệu.
    new MutationObserver(translate).observe(document.body, {
      subtree: true, childList: true, characterData: true, attributeFilter: ['placeholder']
    });
    translate();
  }, { once: true });
})();
