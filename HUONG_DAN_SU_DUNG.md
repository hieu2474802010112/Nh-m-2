# 📖 HƯỚNG DẪN SỬ DỤNG HỆ THỐNG QUẢN LÝ ĐẶT PHÒNG HỌP (IT COMPANY)

Chào mừng bạn đến với hệ thống Quản lý đặt phòng họp thế hệ mới dành cho các doanh nghiệp Công nghệ thông tin. Hệ thống được phát triển với giao diện tối (Dark Tech Theme) hiện đại, hỗ trợ các tính năng thời gian thực và tích hợp liên kết cuộc họp trực tuyến.

---

## 🚀 I. Khởi chạy ứng dụng (Dành cho nhà phát triển)

1. Cài đặt các gói thư viện cần thiết:
   `ash
   npm install
   `
2. Chạy ứng dụng ở chế độ phát triển (Local Server):
   `ash
   npm run dev
   `
3. Mở trình duyệt và truy cập: **http://localhost:5173/**
4. Build sản phẩm (nếu cần triển khai thực tế):
   `ash
   npm run build
   `

---

## 🛠️ II. Các tính năng chính & Cách sử dụng

### 1. Tổng quan hệ thống (Dashboard)
* **Mục đích:** Cung cấp bức tranh toàn cảnh về hiệu suất sử dụng phòng họp của công ty.
* **Các chỉ số chính:**
  - Tổng số phòng họp trên các tầng.
  - Số phòng hiện đang trống (Available) có thể đặt ngay.
  - Số phòng đang diễn ra cuộc họp (Occupied).
  - Số phòng đang bảo trì thiết bị (Maintenance).
* **Xu hướng sử dụng:** Biểu đồ đường phân tích các khung giờ cao điểm trong ngày dựa trên dữ liệu đặt phòng thực tế của nhân viên.
* **Quy định Check-in (Ghost Meeting Prevention):** Banner nhắc nhở quy định check-in. Nhân viên cần nhấn nút **Check-in** trong vòng 15 phút từ lúc cuộc họp bắt đầu, nếu không phòng sẽ tự động giải phóng về trạng thái "Trống" để tránh lãng phí tài nguyên.

### 2. Quản lý phòng họp (Room Management)
* **Mục đích:** Xem danh sách, thêm, sửa hoặc xóa các phòng họp trong hệ thống.
* **Phân quyền vai trò (Role):** 
  - Ở thanh menu bên trái, bạn có thể chuyển đổi giữa **Quản lý phòng họp** (Room Manager - toàn quyền thêm/sửa/xóa) và **Nhân viên (Host)** (chỉ có quyền đặt phòng, không có quyền xóa phòng).
* **Theo dõi thiết bị:** Mỗi phòng hiển thị danh sách thiết bị đi kèm (Wi-Fi, Máy chiếu, Micro, Hybrid Camera...) kèm trạng thái sức khỏe của thiết bị (Hoạt động tốt - Xanh, Hoạt động kém - Vàng, Hỏng - Đỏ).
* **Xóa phòng họp thông minh:** Khi xóa phòng, toàn bộ lịch đặt phòng của phòng họp đó sẽ tự động chuyển sang trạng thái "Đã hủy" (Cascade Delete) để tránh lỗi dữ liệu.

### 3. Lịch trống phòng (Availability Calendar)
* **Mục đích:** Tra cứu khung giờ rảnh của tất cả các phòng họp theo ngày.
* **Cách sử dụng:**
  - Bạn có thể chuyển đổi qua lại giữa các ngày bằng nút mũi tên.
  - Nhấp vào bất kỳ ô trạng thái màu xanh lá nào (khung giờ trống của phòng tương ứng) để mở nhanh form đặt phòng với thông tin phòng họp và thời gian được điền sẵn tự động.

### 4. Lịch sử đặt phòng (Booking History)
* **Mục đích:** Theo dõi, tìm kiếm và quản lý tất cả các lượt đặt phòng họp trong quá khứ và tương lai.
* **Tính năng:**
  - **Tìm kiếm:** Nhập tên cuộc họp, tên phòng họp hoặc tên người tổ chức để tìm kiếm tức thời.
  - **Bộ lọc:** Lọc lịch họp theo trạng thái (Tất cả, Đã xác nhận, Hoàn thành, Đã hủy...).
  - **Hủy đặt phòng:** Đối với các lịch họp chưa diễn ra, bạn có thể nhấn nút **Hủy** để giải phóng phòng.

### 5. Màn hình cửa phòng họp (Kiosk View)
* **Mục đích:** Giả lập màn hình máy tính bảng (kích thước chuẩn 1024x768) được gắn trước cửa mỗi phòng họp thực tế.
* **Các chế độ hiển thị:**
  - **Trạng thái Trống (Màu xanh):** Cho phép người dùng bấm **Đặt nhanh tại chỗ** hoặc **Quét mã QR** bằng điện thoại.
  - **Trạng thái Đang họp (Màu đỏ):** Hiển thị tên cuộc họp, người chủ trì, thời gian bắt đầu - kết thúc thực tế và thời gian đếm ngược.
  - **Đồng hồ thời gian thực:** Chạy liên tục từng giây theo múi giờ thực tế.
* **Tính năng liên kết Zoom đặc biệt:**
  - Nhấp chuột trực tiếp vào **Mã QR** trên Kiosk để mở Modal.
  - Nhấn nút **"Khởi tạo cuộc họp & Kết nối Zoom"**: Hệ thống sẽ tự động khởi tạo lịch họp khẩn cấp 30 phút, sinh link Zoom ngẫu nhiên chân thực, cập nhật trạng thái phòng thành "Đang họp" (đổi giao diện Kiosk sang màu đỏ) và tự động mở tab mới kết nối thẳng tới cuộc họp Zoom.

---

## 💾 III. Cơ chế lưu trữ dữ liệu (Data Persistence)
Ứng dụng sử dụng bộ nhớ cục bộ localStorage của trình duyệt. Mọi hành động thêm phòng, đặt lịch họp, hủy phòng họp hoặc check-in đều được lưu lại ngay lập tức. Bạn có thể F5 tải lại trang thoải mái mà không lo bị mất dữ liệu đã cấu hình trước đó.
