# Việt hóa vivo Office

Công cụ tiếng Việt dành cho **vivo Office / PC Suite 7.2.1 bản Trung Quốc** trên Windows. Chạy ngoại tuyến, có từ điển chỉnh sửa được và chức năng khôi phục bản gốc. Đây là dự án cộng đồng, độc lập với vivo.

**[Tải VietHoa.exe](https://github.com/lquan-tech/vivo-office-vi/releases/latest/download/VietHoa.exe)** · [Bản phát hành và SHA-256](https://github.com/lquan-tech/vivo-office-vi/releases/latest) · [Hướng dẫn](Huong-dan.txt)

## Cách dùng

1. Thoát hẳn vivo Office ở khay hệ thống cạnh đồng hồ. Đóng các cửa sổ chiếu màn hình, cuộc gọi, camera và điều khiển PC.
2. Nhấp phải `VietHoa.exe` → **Run as administrator**. Không cần cài Python. Chuẩn bị khoảng 1,1 GB trống.
3. Kiểm tra đường dẫn `C:\Program Files (x86)\pcsuite`. Nếu ứng dụng nằm ở nơi khác, nhấn **Chọn…** và chọn thư mục chứa `pcsuite.exe`.
4. Nhấn **Việt hóa** khi cài lần đầu, hoặc **Cập nhật** nếu đã dùng phiên bản cũ của công cụ. Chờ báo hoàn tất rồi mở vivo Office bình thường.

**Khôi phục:** Thoát vivo Office, mở công cụ và bấm **Khôi phục**. Giữ thư mục `pcsuite\_VietHoa_vivo` vì đây là nơi lưu tài nguyên gốc. Nên khôi phục trước khi cập nhật ứng dụng vivo. Công cụ sẽ dừng nếu phát hiện tài nguyên đã bị thay đổi ngoài dự kiến.

**Sửa câu dịch:** Mở **Từ điển**, tìm theo tiếng Trung hoặc tiếng Việt không dấu, sửa rồi bấm **Lưu bản dịch**. Giữ nguyên các biến như `{0}`, `XX`, `YY`. Nhấn **Cập nhật** để áp dụng. Tùy chỉnh nằm trong `tuy-chinh.json` cạnh tệp `.exe`.

## Phạm vi

**1.3.1** bổ sung tiếng Việt cho hộp đăng nhập. Trang tài khoản chính thức của vivo được mở với ngôn ngữ `vi_VN`. Công cụ dịch thêm một số nhãn, gợi ý nhập liệu và phần giới thiệu bên trái. Máy chủ tài khoản và mã vùng mặc định vẫn theo bản nội địa.

Phiên bản 1.3.0 mở rộng bản dịch cho các màn hình khi kết nối điện thoại/máy tính bảng: bảng thiết bị, cài đặt **Chuyển tiếp**, hộp thoại sao lưu ảnh/video và sao lưu toàn bộ thiết bị, hướng dẫn kết nối USB, thông báo lỗi kết nối và giới hạn truyền tệp qua đám mây, đồng thời rút gọn các nhãn bị xuống dòng.

Bản này cũng bổ sung lời nhắc và thông báo cuộc họp trong Lịch, trạng thái chép lời trong Ghi âm, chia sẻ Ghi chú qua liên kết, hạn dùng dung lượng đám mây và thông báo khi quản lý ảnh, tệp.

Các phần trước đó gồm thanh bên, thẻ Trang chủ, **Cài đặt → Đồng bộ**, menu Album, ngày âm lịch và 24 tiết khí, trình soạn thảo Ghi chú, vivoControl 3.0.6, màn hình riêng tư và hộp chọn camera. Với đầy đủ thành phần, công cụ xử lý **3.977 mục từ điển** và **6.316 vị trí nhãn** (tăng 824 vị trí so với 1.2.0). Một số câu dùng lại ở nhiều cửa sổ.

Trong ô Lịch, ngày âm được ghi bằng số. Ngày đầu tháng có thêm số tháng, ví dụ `1/11` là mùng một tháng 11 âm lịch. Chữ `N` sau số tháng đánh dấu tháng nhuận. Ứng dụng vẫn dùng lịch và ngày lễ của bản nội địa.

Nội dung từ máy chủ, điện thoại, chữ trong hình ảnh, tên thiết bị camera ảo trong ứng dụng bên thứ ba và các cửa sổ Qt riêng (chiếu màn hình, cuộc gọi) ở bản nội địa vẫn dùng tiếng Trung do các tệp thực thi/DLL đã ký không hỗ trợ chọn ngôn ngữ khác ngoài `zh-CN` ở chế độ nội địa.

Nếu gặp chữ còn sót hoặc bị cắt, [mở một issue](https://github.com/lquan-tech/vivo-office-vi/issues/new) kèm phiên bản, đường dẫn tới màn hình và ảnh chụp đã che dữ liệu cá nhân.

Mã nguồn và cách đóng gói nằm trong [source](source/README.md). Bản phát hành chỉ chứa công cụ Việt hóa, hướng dẫn và mã kiểm tra; bạn cần cài vivo Office riêng.
