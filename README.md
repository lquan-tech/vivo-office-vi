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

Phiên bản 1.2.0 bổ sung nhãn thanh bên, thẻ Trang chủ, dịch vụ đám mây, **Cài đặt → Đồng bộ** và các câu ghép theo trạng thái đăng nhập. Bản này cũng dịch menu Album, tiêu đề Ghi âm, tên các thứ, ngày âm lịch và 24 tiết khí trong Lịch.

Ngoài ra còn có trình soạn thảo Ghi chú, quản lý tệp, sao lưu, kết nối, vivoControl 3.0.6, màn hình riêng tư và hộp chọn camera. Với đầy đủ thành phần, công cụ xử lý **3.977 mục từ điển** và **5.492 vị trí nhãn**. Một số câu dùng lại ở nhiều cửa sổ.

Trong ô Lịch, ngày âm được ghi bằng số. Ngày đầu tháng có thêm số tháng, ví dụ `1/11` là mùng một tháng 11 âm lịch. Chữ `N` sau số tháng đánh dấu tháng nhuận. Ứng dụng vẫn dùng lịch và ngày lễ của bản nội địa.

Nội dung từ máy chủ, điện thoại, chữ trong hình ảnh và một số cửa sổ riêng như cuộc gọi hay chiếu màn hình có thể vẫn dùng tiếng Trung.

Nếu gặp chữ còn sót hoặc bị cắt, [mở một issue](https://github.com/lquan-tech/vivo-office-vi/issues/new) kèm phiên bản, đường dẫn tới màn hình và ảnh chụp đã che dữ liệu cá nhân.

Mã nguồn và cách đóng gói nằm trong [source](source/README.md). Bản phát hành chỉ chứa công cụ Việt hóa, hướng dẫn và mã kiểm tra; bạn cần cài vivo Office riêng.
