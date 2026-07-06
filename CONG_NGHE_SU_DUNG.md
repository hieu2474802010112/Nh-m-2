# 💻 DANH MỤC MÔI TRƯỜNG VÀ CÔNG NGHỆ SỬ DỤNG

Tài liệu này liệt kê chi tiết các công nghệ, môi trường chạy, hệ quản trị cơ sở dữ liệu và cấu hình ảo hóa Docker được áp dụng trong dự án **Hệ thống Quản lý đặt phòng họp**.

---

## 1. Môi trường và Công nghệ sử dụng

### 🔹 Ngôn ngữ lập trình & Kịch bản:
* **TypeScript (TSX):** Ngôn ngữ chính dùng để phát triển các component logic trong ứng dụng, giúp kiểm soát kiểu dữ liệu chặt chẽ và hạn chế tối đa lỗi runtime.
* **JavaScript (ES6+):** Xử lý kịch bản, các tính năng thời gian thực và đồng bộ dữ liệu.
* **HTML5 & CSS3:** Xây dựng cấu trúc trang và thiết kế giao diện tùy biến (Dark Tech Theme).

### 🔹 Thư viện và Khung làm việc (Frameworks & Libraries):
* **React (v18.3.1):** Thư viện JavaScript dùng để xây dựng giao diện người dùng tương tác hiệu năng cao.
* **Vite (v6.3.5):** Công cụ xây dựng (Build Tool) thế hệ mới siêu nhanh cho ứng dụng Frontend.
* **Tailwind CSS (v4.1.12):** Framework CSS hỗ trợ thiết kế giao diện nhanh chóng, phản hồi tốt (Responsive UI) trên cả máy tính và thiết bị di động (Kiosk View).
* **Recharts (v2.15.2):** Thư viện vẽ biểu đồ tương tác, dùng để biểu diễn Xu hướng sử dụng phòng họp và phản hồi cuộc họp trực quan.
* **Lucide React:** Bộ thư viện icon vector hiện đại, tối giản.

### 🔹 Hệ quản trị cơ sở dữ liệu (CSDL):
* **Trình diễn Frontend:** Sử dụng **Web Storage API (LocalStorage)** để lưu trữ và quản lý trạng thái của các phòng họp cùng lịch sử đặt phòng trực tiếp trên trình duyệt của người dùng (giữ lại dữ liệu ngay cả khi tải lại trang F5).
* **Môi trường mở rộng (Backend liên kết):** Tương thích kết nối với các hệ cơ sở dữ liệu quan hệ như **PostgreSQL / Supabase** thông qua các API RESTful.

---

## 2. Công cụ / Nền tảng ảo hóa (Docker)

Để triển khai ứng dụng trên các môi trường đám mây một cách độc lập và nhất quán, dự án hỗ trợ đóng gói dưới dạng container Docker sử dụng máy chủ web Nginx gọn nhẹ để phân phối các tệp tĩnh sau khi build.

### 📄 Cấu hình tệp Dockerfile mẫu của dự án:
Tệp tin Dockerfile này được đặt tại thư mục gốc của dự án để tự động build mã nguồn và khởi chạy trên cổng 80:

`dockerfile
# Bước 1: Build ứng dụng React/Vite bằng Node.js
FROM node:20-alpine AS build-stage
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Bước 2: Chạy ứng dụng trên Nginx Server gọn nhẹ
FROM nginx:1.25-alpine AS production-stage
COPY --from=build-stage /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
`

### 📄 Cấu hình tệp .dockerignore đi kèm:
Tránh sao chép các tệp tin không cần thiết vào trong Docker image nhằm tối ưu hóa dung lượng:

`	ext
node_modules
dist
build
.git
.gitignore
*.log
`

---

## 🐳 3. Hướng dẫn chạy ứng dụng bằng Docker

1. **Xây dựng Docker Image (Build):**
   `ash
   docker build -t meeting-room-manager:latest .
   `
2. **Khởi chạy Docker Container (Run):**
   `ash
   docker run -d -p 8080:80 --name meeting-room-container meeting-room-manager:latest
   `
   *Ứng dụng sẽ chạy tại địa chỉ: **http://localhost:8080***
