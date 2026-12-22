# Việt hóa vivo Office 7.2.1

`VietHoa.py` dùng Python 3.11+ và Tk. Từ thư mục `source`:

```powershell
python VietHoa.py
python VietHoa.py --root 'C:\Program Files (x86)\pcsuite' scan
```

`scan` chỉ kiểm tra. `apply` ghi sau khi tạo bản sao và xác minh. `update` dựng lại các gói từ bản sao gốc, kiểm tra xong mới chuyển từ bản dịch cũ sang bản mới. `restore` khôi phục các tệp gốc. Dùng bản sao thư mục khi phát triển. Đóng gói từ `source` bằng Python 3.13 và PyInstaller 6.17:

```powershell
python -m pip install pyinstaller==6.17.0
python -m PyInstaller --onefile --windowed --noupx --icon vi.ico --add-data 'vi.json;.' --add-data 'ui.json;.' --add-data 'login-vi.js;.' --add-data 'vi.ico;.' VietHoa.py
```

## Tài nguyên

- `resources_vivo.py` đọc hai gói ASAR. Các tệp `locales-*.js` ánh xạ tên bảng sang số mô-đun. `framework.json` là mốc để tìm nhóm `JSON.parse` trong Webpack. Công cụ ghép theo khóa, kiểm tra biến và dùng `vi.json` để bổ sung. Bản nội địa dùng `zh_CN` nên chỉ nội dung hiển thị được thay trong nhánh này. Các chuỗi trong tệp chỉnh sửa TinyMCE, bộ chọn ngày, HTML và tài nguyên riêng của vivoControl được xử lý riêng.
- `ui.json` chứa vị trí byte của chuỗi giao diện, kiểu chuỗi, cách ghép nếu cần và SHA-256 từng tệp. Công cụ kiểm tra trước khi dùng chỉ mục. `index-ui.cjs` chỉ dùng khi phát triển để phân tích cú pháp với Acorn của Node 24, không thực thi mã ứng dụng. Dùng thư mục **gốc chưa Việt hóa** để dựng lại chỉ mục: `node --expose-internals index-ui.cjs 'C:\Program Files (x86)\pcsuite' ui-new.json`. Khi đổi phiên bản cần đối chiếu lại tên gói, cấu trúc, ánh xạ mô-đun và bản dịch, rồi thử trên bản sao.
- Chỉ dịch các vị trí hiển thị đã rà soát. Các thẻ Trang chủ ghép nội dung qua `XX` và `YY`; hộp đồng bộ dùng tên hiển thị để chọn thao tác nên phải cập nhật cả các phép so sánh và không được đặt trùng tên. Với `app-components.js`, áp dụng chỉ mục trên dữ liệu gốc trước khi thay bảng điều khiển.
- Ghi chú dùng hai bảng TinyMCE `zh_CN.js` và `zh_CN_in.js`. Cần giữ mã đăng ký tương ứng của từng bảng khi ghép khóa với `vi_VN.js`. Các nhãn trong 33 phần mở rộng của trình soạn thảo được chọn riêng bằng `index-ui.cjs`.
- `calendar_display`, `connection_display` và `display_templates` xử lý câu ghép về ngày giờ, lịch lặp, thiết bị, sao lưu, tìm kiếm, ghi âm và hạn dùng dung lượng. Công cụ kiểm tra SHA-256 của từng gói JS và số lần khớp của các mẫu. Khi đổi phiên bản cần đối chiếu lại cả các mẫu này.
- Giữ trường ngày âm dùng nội bộ, dữ liệu `RRULE`, tên thư mục, tên camera ảo, giá trị tra cứu (`APPLY_NAME`, `open_clause`, `fail_reason`) và nhãn thống kê (`getTasksortPageName`, `getFileNameByType`). `FileOperationFailureError` chứa các chuỗi dùng để nhận diện lỗi hệ điều hành. Khi dịch thông báo lỗi tệp, chỉ đổi phần hiển thị trong `FileOperationFailureReason` và `WinFileOperationText`.
- `installer.py` chỉ ghi bốn đường dẫn trong `TARGETS` và thư mục sao lưu. Dữ liệu khác trong ASAR được chép nguyên byte. Metadata kích thước, vị trí, SHA-256 và các khối của mục chỉnh sửa được tính lại. Tài nguyên Qt RCC v2 được cập nhật ở bảng chọn camera.
- `login_display` chọn `lang=vi_VN` trong URL đăng nhập PC và dịch chú thích `loginSwiper` sau khi ứng dụng tải cấu hình. Ảnh, thứ tự, mã trang, `client_id` và địa chỉ chuyển hướng giữ nguyên. `login_labels` kiểm tra SHA-256 gốc trước khi nối `login-vi.js` vào `preload-welcome.js`. Phần bổ sung chỉ dịch các nhãn và thuộc tính `placeholder` khớp danh sách trên trang đăng nhập `https://passport.vivo.com.cn`. Không đọc giá trị nhập, xử lý sự kiện đăng nhập hay gửi yêu cầu mạng. Giữ danh sách cố định trong mã nguồn để tệp tùy chỉnh không thay đổi các nút của trang tài khoản.
- Trên Windows, dùng `ReplaceFileW` khi cài và khôi phục để giữ DACL của tài nguyên. Tạo thư mục dựng gói bằng `mkdir` thông thường để tệp sao lưu và `active.json` kế thừa quyền đọc. Không dùng `TemporaryDirectory` để chuyển trực tiếp tệp vào thư mục cài đặt: khi chạy nâng quyền, Python 3.13 có thể giới hạn quyền đọc ở tài khoản quản trị.

## Kiểm chứng trên bản sao

Thử `scan`, `apply`, `update`, `restore` bằng `VietHoa.exe` trên bản sao bốn tệp. So sánh tất cả 28.115 mục đóng gói có offset (23.344 mục trong `app.asar` và 4.771 mục trong `vivoControl/resources/app.asar`): 120 mục thay đổi, chỉ thuộc `dist`; 110 tệp JS (`101` trong `app.asar`, `9` trong `vivoControl`) đã qua kiểm tra cú pháp `node --check`. Cả 3.055 khóa của bảy bảng giao diện chính và 668 mục ở hai bảng TinyMCE có giá trị, khớp khóa gốc, không còn chữ Hán trong giá trị và giữ biến. Đã đối chiếu các câu ghép Trang chủ, nhãn menu, phần Đồng bộ, nhánh xử lý nút, bộ đếm sao lưu/truyền tệp, hướng dẫn USB và điều kiện chuyển trạng thái trong mã được đóng gói. Đã thử tên trùng, lỗi khi thay gói thứ hai và đối chiếu SHA-256 cả bốn tệp sau khôi phục.

Đã kiểm tra DACL kế thừa và DACL có thêm quyền riêng cho tệp trước khi cài, sau khi cài và sau khôi phục. Khi kết nối điện thoại qua mạng (không phải USB), đã kiểm tra trực tiếp bảng thiết bị, cài đặt Chuyển tiếp (cuộc gọi, thông báo, camera) và hộp thoại sao lưu; luồng USB trực tiếp, cuộc gọi đến và truyền tệp thực tế chưa được kích hoạt. Bảng dịch `vi-VN.qm` có đầy đủ khóa trong `phonecall_core.dll` (29/29) và `vivoScreenUI.dll` (157/157), nhưng chế độ nội địa (`isExport=false`) cố định chọn `zh-CN`. Công cụ giữ nguyên toàn bộ DLL/EXE đã ký.

## Đối chiếu hiện vật (REA, phân tích tĩnh)

- Hộp đăng nhập (v1.3.1): `ev_f628f8c51f5d8b08b99cb6b08fbccff43be3fce435010bc07db0d2c1d9e4ef93` trên bản đã Việt hóa 1.3.0, giới hạn ở `renderer.js`, `preload-welcome.js`, `app-components.js`. REA ghi nhận 35 sai khác toàn vẹn trong kiểm kê; công cụ đối chiếu riêng các mục đã chọn với gói sao lưu gốc. Nội dung trang web của vivo có thể thay đổi độc lập với phiên bản PC Suite.
- Kết nối thiết bị và sao lưu (v1.3.0): `ev_1fe5e251d116499c691b457f8aae1756c67f92285b93e0d059e0a200c17b74a2` (`app-connection.js`, `components-connection.js`, `136.js`, `137.js`, `140.js`, `27.js`, `195.js`) và `ev_a0004abc369b8ab69735143b7b8e4d532df3bf37e06dba422bab202b2d872fd5` (`app-modules.js`, `child-window.js`).
- Mô-đun Qt riêng (`phonecall.exe`, `phonecall_core.dll`, `vivoScreen.exe`, `vivoScreenUI.dll`): `ev_d5049cff7446e5f1494b55df41128fac5ef04859a17a2a88a200e73070826aab`, `ev_ecdcc1b5f24bd3849e8f6af7a186d2cbd5254a3cccbf6f5f78afcfe93585f396`, `ev_e1513efb75a88b50e305c2d086f5fa10de0c9074cc8897e1740db59fc117c9d2`. Các DLL/EXE này có chữ ký số hợp lệ của vivo Mobile Communication Co., Ltd.
- Ghi chú: `ev_2662bcaaab5d9886df74ec6e56150adcbc0de840d9161d66aa7b720abb5d95e2` (chọn `135.js`, `app-modules-note.js`, `zh_CN_in.js` và phần mở rộng `vnoteheading`). Phạm vi này chỉ bao gồm mã đóng gói; dữ liệu đồng bộ và nội dung từ máy chủ nằm ngoài phạm vi.
- Lịch: `ev_81c8b2e7485afbe2af05a985ca16946d001da49374a36c4fcf27b085063167b0` (phân tích tĩnh sáu tệp `15.js`, `36.js`, `167.js`, `176.js`, `138.js`, `app-modules.js` trong ASAR gốc). Đã đối chiếu riêng các nhãn ngày âm và 24 tiết khí. Việc hiển thị lại ngày không chuyển đổi dữ liệu lịch sang múi giờ hay ngày lễ Việt Nam.
- v1.2.0: `ev_dfebe27d88e147cbb2fccd5814b598dea0a91be7fb6028934f64159d3ca63f50` (chọn `137.js`, `app-components.js`, `renderer.js` trong ASAR gốc để đối chiếu Trang chủ và Đồng bộ). Đây là phạm vi chọn lọc; các tệp khác được rà bằng chỉ mục Acorn và kiểm tra tài nguyên riêng.
- PC Suite: `ev_6b0efe0175c1696986dd4646ad8c26d5817de03927f664d79af3a689b3c877c4` (manifest và bảng locale được chọn). REA ghi nhận 35 sai khác dữ liệu toàn vẹn trong lần kiểm kê gói, gồm tệp thư viện unpacked. Các mục `dist/electron` có metadata được đối chiếu riêng trước khi xử lý. Mã nhận diện gói gốc: `d0f66da5c541eb9974e5787713a27cc9cd3c8d4d605666f8fafeb196b61ce9a9`.
- vivoControl: `ev_70dcd132db81cd992b87f3f10f179cd74a62773d357932b6fc55c1c6c59bea3a` (manifest; các bảng được đọc riêng). Mã nhận diện gói gốc: `c60ba01af233e362490d465010f4aaba78e9a73183ca6c58f71d9148ed7e13d6`.
- Kiểm kê tài nguyên PE của màn hình, camera, cuộc gọi: `ev_fee0d965d12a9afbe0326464aeaaa5166d83bfb3a7b25b159354060ab7b08db3`, `ev_8e5ecf6d534b45b859f586533e8b888bf99e6f7449ce01a168d3c5f0085ab322`, `ev_c99aa2192f65fe06c6100ec1ae7e4fd19fb6c0df83b15e4fd31e1c71dc0e9cea`. Kiểm kê PE không cho biết quyết định chọn ngôn ngữ lúc chạy.
