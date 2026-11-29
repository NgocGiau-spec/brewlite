# Hướng dẫn Triển khai & Vận hành Production — BrewLite (Task 3.2)

Tài liệu này mô tả chi tiết mô hình triển khai thực tế của **BrewLite** từ môi trường phát triển cục bộ (`Local`), đường ống tích hợp/phân phối liên tục (`CI/CD`) đến môi trường vận hành thực tế (`Production — AWS EC2`), đồng nhất với sơ đồ `docs/diagrams/deployment-aws`.

---

## 1. Phân tách ranh giới ba môi trường

| Môi trường | Thành phần chạy thực tế | Cơ sở dữ liệu & Lưu trữ | Quản lý cấu hình & Bí mật |
| :--- | :--- | :--- | :--- |
| **1. Local (Phát triển)** | `Next.js dev (:3000)`, `NestJS watch (:3001)` hoặc full-stack `docker-compose.yml` | Container `PostgreSQL 16` cục bộ (`localhost:5433` hoặc `postgres:5432`) | `.env` / `.env.local` dựa trên `.env.example` (bị loại khỏi Git bởi `.gitignore`) |
| **2. CI/CD (GitHub Actions & GHCR)** | Ubuntu runner chạy `ci.yml` (PR/push) và `cd.yml` (tag `v*` / manual dispatch); đóng gói image `linux/amd64` đẩy lên `ghcr.io/ngocgiau-spec/brewlite` | Service container `postgres:16` tạm thời chỉ phục vụ integration test | **GitHub Environment Secrets (`production`)**: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` |
| **3. Production (AWS EC2)** | `compose.prod.yml` chạy 4 container trên mạng nội bộ `internal`: `caddy`, `web`, `api`, `postgres` | Named volume bền vững `postgres_data` (`/var/lib/postgresql/data`), `caddy_data`, `caddy_config` và thư mục `./uploads` | Tệp biệt lập trên máy chủ `/home/ubuntu/brewlite/deploy/.env.production` (`chmod 600`) |

---

## 2. Kiến trúc mạng, Giao thức và Cổng dịch vụ trên Production

Toàn bộ stack production trên máy chủ **Amazon EC2 (Ubuntu 24.04)** được cô lập trong mạng cầu nối nội bộ Docker `internal`:

- **`caddy` (`caddy:2-alpine`) — Điểm vào công cộng duy nhất**:
  - Mở cổng `80/tcp` (tự động chuyển hướng sang HTTPS) và `443/tcp` (`TLS 1.3`, tự động cấp/gia hạn chứng chỉ số cho `SITE_DOMAIN`).
  - Định tuyến nội bộ:
    - `/api/*` → `http://api:3001` (NestJS REST API).
    - `/*` → `http://web:3000` (Next.js App Router & PWA shell).
- **`web` (`node:24-bookworm-slim` · `Next.js standalone`)**:
  - Chỉ lắng nghe nội bộ `expose: 3000`, không mở cổng ra host EC2 hay Internet.
- **`api` (`node:24-bookworm-slim` · `NestJS`)**:
  - Chạy bằng tài khoản không đặc quyền (`USER node`), chỉ lắng nghe nội bộ `expose: 3001`.
  - Giao tiếp ra ngoài tới `smtp.gmail.com` qua **`SMTPS :465` (`secure: true`)** để gửi mã xác thực OTP 6 số khi đăng ký tài khoản.
- **`postgres` (`postgres:16-alpine`)**:
  - Chỉ lắng nghe nội bộ `:5432` trên mạng `internal`; **tuyệt đối không publish cổng `5432` ra ngoài**, ngăn chặn truy cập trực tiếp từ Internet.
  - Gắn Docker named volume `postgres_data:/var/lib/postgresql/data` để bảo toàn dữ liệu qua các lần cập nhật container.

---

## 3. Biến môi trường, Health Check và Nhật ký (Logging)

### 3.1. Danh mục biến cấu hình Production (`deploy/.env.production` — chỉ ghi tên biến, không lưu giá trị thật vào Git)
- `SITE_DOMAIN`: Tên miền HTTPS công khai của hệ thống.
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`: Thông tin khởi tạo và xác thực PostgreSQL nội bộ.
- `DATABASE_URL`: Chuỗi kết nối Prisma từ `api` sang `postgres:5432` trong mạng nội bộ Docker.
- `JWT_SECRET`: Khóa bí mật ký Access JWT (tối thiểu 32 byte ngẫu nhiên).
- `SMTP_USER`, `SMTP_PASS`: Tài khoản và App Password gửi OTP qua Gmail SMTPS (`:465`).
- `ENABLE_MOCK_PAYMENTS=true`, `MOCK_PAYMENT_OUTCOME=SUCCESS`: Cấu hình bộ xử lý thanh toán Ví/Thẻ mô phỏng phía server (`SUCCESS` / `FAILED` / `UNKNOWN`).

### 3.2. Cơ chế Health Check & Thứ tự khởi động
1. **`postgres`**: Thực thi `pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"` mỗi `10s` (`timeout: 5s`, `retries: 10`).
2. **`api`**: Chỉ khởi động sau khi `postgres` đạt `service_healthy`; kiểm tra mỗi `15s` bằng yêu cầu nội bộ `GET http://127.0.0.1:3001/api/health`.
3. **`web` & `caddy`**: Chỉ nhận lưu lượng sau khi `api` đạt trạng thái `healthy`.
4. **Smoke Test sau triển khai (`deploy/smoke.mjs`)**: Xác minh tự động từ bên ngoài qua HTTPS rằng `/api/health`, `/api/products`, `/`, `/menu` và `/login` đều phản hồi hợp lệ.

### 3.3. Chính sách Logging an toàn
- Cả 4 container áp dụng `json-file` log driver với giới hạn xoay vòng `max-size: "10m"`, `max-file: "3"` (tối đa `30 MB`/container).
- `deploy/Caddyfile` ghi access log JSON ra `stdout` nhưng dùng bộ lọc `filter` xóa `request>uri`, `request>headers` và `resp_headers` để không lưu cookie `HttpOnly`, JWT hay tham số nhạy cảm vào log.

---

## 4. Quy trình Phát hành Tự động (CD), Migration An toàn và Rollback

Luồng phát hành chuẩn trong `.github/workflows/cd.yml` và `deploy/release.sh`:

1. **Quality Gate & Đóng gói Image**: Chạy lại toàn bộ kiểm tra `lint`, `unit/integration test` và `build`; đóng gói cặp image `ghcr.io/ngocgiau-spec/brewlite/web:<commit-sha>` và `api:<commit-sha>`.
2. **Khóa triển khai & Ghi nhận phiên bản cũ**: Trên EC2, `deploy/release.sh` tạo khóa `.deploy.lock` chống chạy chồng chéo và lưu mã image đang chạy vào `deploy/releases/<sha>/`.
3. **Cổng an toàn Database Migration**:
   - Kiểm tra `prisma migrate status`. Nếu có migration mới mà lượt chạy CD chưa bật cờ phê duyệt `allow_migrations=true`, quá trình triển khai dừng ngay trước khi tác động vào dịch vụ đang chạy.
   - Khi có migration hợp lệ được duyệt: tạo bản sao lưu `pg_dump -Fc` vào `deploy/backups/`, kiểm chứng danh mục bằng `pg_restore --list`, dừng `web`/`api` cũ, chạy `prisma migrate deploy` rồi khởi chạy image mới.
4. **Quy trình Quay lui (Rollback)**:
   - **Trường hợp lỗi trước khi thay đổi schema CSDL** (container mới không lên `healthy` hoặc trượt smoke test nội bộ): `release.sh` **tự động khôi phục ngay cặp image ổn định trước đó** và khởi động lại `compose.prod.yml`.
   - **Trường hợp quay lui thủ công về một phiên bản `<prev-sha>` tương thích schema**:
     ```bash
     cd /home/ubuntu/brewlite
     API_IMAGE=ghcr.io/ngocgiau-spec/brewlite/api:<prev-sha> \
     WEB_IMAGE=ghcr.io/ngocgiau-spec/brewlite/web:<prev-sha> \
     docker compose -f compose.prod.yml up -d --no-build api web
     node deploy/smoke.mjs "https://<SITE_DOMAIN>"
     ```
   - **Trường hợp sự cố xảy ra sau khi đã áp dụng migration không tương thích ngược**: Hệ thống chặn hạ cấp image mù quáng để bảo vệ dữ liệu; thực hiện bản vá tiến (`forward-fix` migration) đã review hoặc khôi phục tệp `pg_dump` vào cơ sở dữ liệu phục hồi riêng để kiểm tra trước khi chuyển lưu lượng.
