# Thiết kế Kiến trúc Hệ thống BrewLite (Task 3.1)

## 1. Phương pháp tiếp cận: Kiến trúc Phân lớp kết hợp Modular Monolith (C4)

Hệ thống **BrewLite** được thiết kế theo phong cách **Modular Monolith kết hợp Kiến trúc Phân lớp (Layered Architecture)**, ánh xạ trực tiếp theo mô hình **C4 (Context – Container – Component)**:

```mermaid
flowchart TD
    User["Người dùng: Khách hàng, Nhân viên, Quản trị (Trình duyệt / PWA)"]
    Caddy["Tầng Edge / Reverse Proxy: Caddy 2 (TLS 1.3 - HTTPS :443)"]
    Web["Tầng Trình diễn: Next.js 16 App Router / PWA (:3000)"]
    subgraph API["Tầng Ứng dụng & Miền nghiệp vụ: NestJS 12 Modular Monolith (:3001)"]
        Ctrl["REST Controllers & Guards (JWT, RBAC, DTO Validation)"]
        Svc["Domain & Application Services (Auth, Catalog, Commerce, Inventory, Notifications)"]
        Repo["Data Access & Secondary Adapters (Prisma Client, Mock Payment / VNPay, Gmail SMTPS)"]
        Ctrl --> Svc --> Repo
    end
    DB[("Tầng Dữ liệu bền vững: PostgreSQL 16 ACID (:5432)")]
    SMTP["Dịch vụ ngoài: Gmail SMTPS (:465)"]

    User -->|"HTTPS :443"| Caddy
    Caddy -->|"/* (HTTP :3000)"| Web
    Caddy -->|"/api/* (HTTP :3001)"| Ctrl
    Repo -->|"TCP :5432 (SERIALIZABLE)"| DB
    Repo -->|"SMTPS :465 (OTP)"| SMTP
```

Bên trong mỗi module backend, luồng điều khiển tuân thủ nghiêm ngặt nguyên tắc phân lớp một chiều:
1. **Presentation / Primary Adapter (`Controller`, `Guard`, `DTO`)**: Tiếp nhận HTTP/JSON request, kiểm tra xác thực JWT/phiên cookie, phân quyền RBAC (`CUSTOMER`, `STAFF`, `ADMIN`) và kiểm tra tính hợp lệ cú pháp đầu vào (`class-validator`).
2. **Business Logic (`Service`)**: Thực thi quy tắc nghiệp vụ cốt lõi (tính giá đơn hàng, giữ chỗ tồn kho 10 phút, đối soát thanh toán, hoàn tiền mô phỏng, quản lý ca thu ngân).
3. **Data Access & Secondary Adapters (`PrismaService`, `PaymentAdapter`, `EmailService`)**: Giao tiếp giao dịch `ACID` với PostgreSQL qua Prisma ORM và kết nối các tác nhân phụ (thanh toán mô phỏng, gửi OTP qua Gmail).

---

## 2. Chi tiết các thành phần kiến trúc bắt buộc

### 2.1. Frontend Next.js theo hướng Mobile-First / PWA (`apps/web`)
- **Công nghệ**: `Next.js 16` (App Router), `React 19`, `TypeScript`, `Tailwind CSS 4`, chạy ở chế độ `standalone` (`server.js`, cổng nội bộ `3000`).
- **Mobile-First & Trải nghiệm người dùng**: Giao diện ưu tiên màn hình điện thoại cho luồng `Xem menu → Chọn size/topping → Giỏ hàng → Đặt đơn → Thanh toán → Theo dõi đơn`, xử lý tường minh 3 trạng thái giao diện (`loading`, `empty`, `error`) trên mọi màn hình dữ liệu động.
- **PWA (Progressive Web App)**: Cung cấp Web App Manifest và Service Worker phục vụ giao diện vỏ ứng dụng (offline shell) qua HTTPS ở môi trường production; **không lưu đệm (no-cache)** các API nhạy cảm (`/api/auth/*`, `/api/cart/*`, `/api/orders/*`) nhằm tránh rò rỉ dữ liệu phiên hoặc hiển thị sai tồn kho.
- **Nguyên tắc an toàn giá**: Client đồng bộ giỏ hàng kèm phiên bản (`version`) và gọi API `/api/cart/calculate` để hiển thị tạm tính, nhưng **không bao giờ tự quyết định số tiền thanh toán** khi tạo đơn.

### 2.2. Backend NestJS theo Module / Domain (`apps/api`)
Ứng dụng `NestJS 12` (trên `Node.js 24`, cổng nội bộ `3001`) được chia thành các module miền nghiệp vụ rõ ranh giới trong `src/app.module.ts`:

| Module / Thành phần | Trách nhiệm miền nghiệp vụ chính |
| :--- | :--- |
| `AuthModule` | Đăng ký tài khoản với mật khẩu băm `bcrypt` (15 ký tự đến 72 byte UTF-8), gửi và xác minh OTP 6 số qua `Gmail SMTPS (:465)`, cấp Access JWT (15 phút) + Refresh Session xoay vòng (7 ngày) qua cookie `HttpOnly`, kiểm soát RBAC & chống CSRF. |
| `CategoriesModule`, `ProductsModule`, `ToppingsModule` | Quản lý danh mục, sản phẩm, kích cỡ (`Size` đóng vai trò đơn vị tồn kho SKU với `onHand`, `reserved`, `isAvailable`) và danh sách topping đi kèm. |
| `CommerceModule` (`CommerceService`, `InventoryService`, `PosService`) | Quản lý giỏ hàng, tính giá chuẩn phía server (áp tối đa 1 mã giảm giá theo `maxDiscount`, quy đổi điểm `1 điểm = 100đ`, bảo toàn **sàn thanh toán tối thiểu `10.000đ`**), tạo đơn `PENDING` kèm giữ chỗ 10 phút (`OrderReservation`), xử lý thanh toán, hủy/hoàn tiền trước `PREPARING`, bán hàng tại quầy (`Counter POS` / `CashShift`) và chuyển trạng thái đơn. |
| `NotificationsModule` | Tạo và truy vấn thông báo hệ thống (`PAYMENT_SUCCESS`, `ORDER_STATUS_UPDATED`) gắn với từng sự kiện đơn hàng. |
| `PrismaModule` & `AppController` | Quản lý kết nối `PrismaClient` dùng chung và cung cấp endpoint kiểm tra sức khỏe `GET /api/health`. |

### 2.3. PostgreSQL 16 và Cơ chế Migration an toàn
- **Đảm bảo tính toàn vẹn dữ liệu (`ACID`)**:
  - Các giao dịch đặt đơn, chốt thanh toán, hủy/hoàn tiền và thu hồi đơn hết hạn sử dụng mức cô lập **`SERIALIZABLE`** kết hợp khóa dòng **`SELECT ... FOR UPDATE`** và kiểm tra phiên bản lạc quan (`version`), loại bỏ triệt để lỗi bán vượt tồn kho (overselling), dùng vượt lượt mã giảm giá hoặc trừ trùng điểm thưởng.
  - Ràng buộc cơ sở dữ liệu kết hợp `partial unique index` (`payments_single_success_per_order WHERE status = 'SUCCESS'`) đảm bảo mỗi đơn hàng chỉ có tối đa một giao dịch thu tiền thành công.
  - Dữ liệu lịch sử đơn lưu bản chụp (`productName`, `sizeName`, `unitPrice`, `toppingName`, `couponCodeSnapshot`) để không bị sai lệch khi quản trị viên đổi giá catalog về sau.
- **Cơ chế Prisma Migrate an toàn**:
  - Ở môi trường phát triển (`local`), thay đổi lược đồ được tạo qua `prisma migrate dev` và lưu thành các tệp SQL bất biến trong `apps/api/prisma/migrations/` được kiểm soát qua Pull Request.
  - Ở môi trường `CI` và `Production`, hệ thống **chỉ thực thi `prisma migrate deploy`** (cấm tuyệt đối `migrate reset`, `db push` hoặc `docker compose down -v`).
  - Trong kịch bản triển khai `deploy/release.sh`, nếu phát hiện có migration mới chưa được bật cờ phê duyệt (`allow_migrations=true`), pipeline lập tức dừng trước khi chạm vào dịch vụ đang chạy. Khi được phép migrate, script bắt buộc sao lưu `pg_dump -Fc`, kiểm tra tính hợp lệ bản sao lưu bằng `pg_restore --list`, dừng container ứng dụng cũ rồi mới chạy `prisma migrate deploy`.

### 2.4. Dịch vụ Thanh toán Mô phỏng (`Mock Payment Adapter`)
- **Thiết kế theo mẫu Adapter phía Server**: Để đáp ứng đúng phạm vi môn học mà không thu thập dữ liệu thẻ thật hay phát sinh giao dịch tài chính thật, `CommerceModule` tích hợp bộ xử lý thanh toán mô phỏng (`ENABLE_MOCK_PAYMENTS=true`) cho hai phương thức **Ví mô phỏng (`WALLET`)** và **Thẻ mô phỏng (`CARD`)**, đồng thời giữ sẵn nhánh mở rộng tùy chọn `VNPay Sandbox` sau cờ cấu hình.
- **Server-Authoritative & Chống gửi trùng (`Idempotency`)**:
  - Client chỉ gửi phương thức thanh toán và khóa `Idempotency-Key`; client không thể tự gửi trạng thái `SUCCESS`.
  - Kết quả mô phỏng được quyết định tất định phía server qua biến cấu hình `MOCK_PAYMENT_OUTCOME` (`SUCCESS`, `FAILED`, `UNKNOWN`):
    - **`SUCCESS`**: Chuyển nguyên tử `Payment → SUCCESS`, `Order → PAID`, `OrderReservation → CONSUMED`, cộng điểm tích lũy `EARN = floor(finalTotal / 10000)` đúng 1 lần và dọn giỏ hàng nếu `version` không đổi.
    - **`FAILED`**: Chuyển `Order → PAYMENT_FAILED`, giữ nguyên giỏ hàng và tài nguyên tạm giữ để khách thử lại tối đa **3 lần** trong cửa sổ **10 phút** với `Idempotency-Key` mới.
    - **`UNKNOWN`**: Giữ trạng thái chờ đối soát, chặn tạo lượt thanh toán mới nhằm ngăn thu tiền trùng; nếu khách tải lại trang và gửi lại cùng `Idempotency-Key`, backend trả lại đúng kết quả đã ghi nhận trong `IdempotencyRecord`.
  - Khi khách hủy đơn `PAID` trước trạng thái `PREPARING`, hệ thống tạo bản ghi `Refund (provider = MOCK, status = SUCCESS)` trong cùng giao dịch hoàn trả tồn kho, lượt mã và điểm thưởng.

### 2.5. Logging, Health Check và Quản lý cấu hình
- **Logging**:
  - Cả 4 container production (`caddy`, `web`, `api`, `postgres`) đều cấu hình Docker `json-file` driver kèm chính sách xoay vòng (`max-size: 10m`, `max-file: 3`) tránh tràn ổ cứng máy chủ.
  - `Caddy` ghi nhật ký truy cập định dạng JSON ra `stdout` và **lọc bỏ tự động các trường nhạy cảm** (`request>uri`, `request>headers`, `resp_headers`) để không lộ JWT, cookie phiên hay thông tin cá nhân vào log.
- **Health Check & Smoke Test**:
  - `postgres`: Kiểm tra mỗi `10s` bằng lệnh `pg_isready`.
  - `api`: Kiểm tra mỗi `15s` qua `GET http://127.0.0.1:3001/api/health`; Docker Compose ràng buộc thứ tự `depends_on: condition: service_healthy` (`postgres → api → web / caddy`).
  - Sau mỗi đợt phát hành, script `deploy/smoke.mjs` kiểm tra đầu-cuối từ bên ngoài qua HTTPS trên các đường dẫn `/api/health`, `/api/products`, `/`, `/menu`, `/login`.
- **Quản lý cấu hình & Bí mật (Secrets)**:
  - Kho mã nguồn chỉ lưu tệp mẫu không chứa bí mật (`.env.example`); các tệp `.env` thật bị loại trừ qua `.gitignore`.
  - Khóa triển khai CI/CD (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`) được bảo vệ trong **GitHub Environment `production`**.
  - Biến môi trường runtime trên máy chủ EC2 (`DATABASE_URL`, `JWT_SECRET`, `POSTGRES_PASSWORD`, `SMTP_USER`, `SMTP_PASS`, `SITE_DOMAIN`) được lưu biệt lập tại `deploy/.env.production` với quyền truy cập `chmod 600`, không bao giờ nhúng secret vào Docker image.

---

## 3. Lý do chọn kiến trúc, Ưu điểm, Hạn chế và Trade-off

### 3.1. So sánh phương án kiến trúc

| Tiêu chí | Modular Monolith + Shared PostgreSQL ACID *(Lựa chọn của BrewLite)* | Microservices + Message Broker / Saga *(Phương án không chọn)* |
| :--- | :--- | :--- |
| **Tính nhất quán tồn kho, mã giảm giá & điểm thưởng** | **Nhất quán mạnh (Strong Consistency)** ngay trong 1 giao dịch `SERIALIZABLE` của PostgreSQL. | Nhất quán cuối cùng (Eventual Consistency); phải cài đặt Saga Coordinator, Outbox Table và giao dịch bù trừ phức tạp. |
| **Độ phức tạp vận hành & Hạ tầng** | Thấp: đóng gói gọn thành 2 image ứng dụng (`web`, `api`) + `postgres` + `caddy` trên 1 máy chủ AWS EC2 nhỏ. | Cao: cần thêm Kafka/RabbitMQ, nhiều database riêng, service discovery và giám sát phân tán tốn RAM/chi phí. |
| **Tốc độ phát triển & Kiểm thử 2 Sprint** | Nhanh, chia sẻ rõ kiểu dữ liệu TypeScript/Prisma, dễ chạy integration/E2E test cục bộ bằng Docker Compose. | Tốn nhiều công sức viết hợp đồng giao tiếp liên dịch vụ và xử lý lỗi mạng nội bộ. |
| **Khả năng mở rộng độc lập từng module** | Giới hạn ở mức nhân bản cả khối `api` (chưa tách riêng từng module như `Catalog` hay `Commerce`). | Mở rộng ngang độc lập từng service rất linh hoạt ở quy mô lưu lượng lớn. |

### 3.2. Ưu điểm, Hạn chế và Trade-off chấp nhận
- **Ưu điểm chính**:
  1. Đảm bảo tuyệt đối tính đúng đắn về tiền tệ, tồn kho theo `Size`, hạn mức mã khuyến mãi và điểm thành viên mà không cần hạ tầng giao dịch phân tán.
  2. Triển khai tinh gọn, dễ tái lập môi trường từ Local → CI → Production nhờ Docker và Prisma Migrate.
  3. Ranh giới module trong NestJS (`Auth`, `Catalog`, `Commerce`, `Notifications`) được tách sạch, tránh biến thành "Big Ball of Mud".
- **Hạn chế**:
  1. Tất cả module nghiệp vụ của backend chạy chung tiến trình `Node.js` và chia sẻ cùng một cụm `PostgreSQL`.
  2. Triển khai trên một máy chủ `AWS EC2` đơn lẻ sẽ có khoảng dừng bảo trì ngắn khi cập nhật schema CSDL và chưa có dự phòng đa vùng (Multi-AZ HA).
- **Trade-off**: Nhóm chủ động **đánh đổi khả năng mở rộng phân tán quy mô lớn** (chưa cần thiết đối với bài toán cửa hàng/chuỗi đồ uống vừa và nhỏ trong phạm vi MVP) để **ưu tiên tính toàn vẹn giao dịch `ACID`, độ tin cậy bảo mật, chi phí vận hành tối ưu và tốc độ bàn giao đúng chuẩn CI/CD qua 2 Sprint**. Khi quy mô tăng trưởng trong tương lai, các module ít phụ thuộc giao dịch đồng bộ (như `Notifications` hoặc đối soát cổng thanh toán ngoài) có thể tách thành worker/service riêng với chi phí chỉnh sửa thấp.

---

## 4. Bảng truy vết Kiến trúc ↔ Deployment Diagram ↔ Mã nguồn

Bảng dưới đây liên kết trực tiếp từng thành phần kiến trúc với các node/container trên sơ đồ triển khai (`Task 3.2`) và vị trí mã nguồn trong repository `NgocGiau-spec/brewlite`:

| Container / Dịch vụ (Task 3.2) | Vai trò trong kiến trúc (Task 3.1) | Tệp cấu hình & Mã nguồn tương ứng |
| :--- | :--- | :--- |
| **`caddy`** (`caddy:2-alpine`) | Reverse Proxy, cấp phát/gia hạn TLS tự động (`HTTPS :443`), nén `zstd/gzip`, lọc log JSON và định tuyến `/*` / `/api/*`. | `deploy/Caddyfile`, `compose.prod.yml` |
| **`web`** (`Node.js 24` / `Next.js 16`) | Tầng giao diện khách hàng/nhân viên/quản trị theo hướng mobile-first & PWA (`standalone` cổng nội bộ `:3000`). | `apps/web/Dockerfile`, `apps/web/app/`, `apps/web/components/`, `apps/web/services/` |
| **`api`** (`Node.js 24` / `NestJS 12`) | Khối Modular Monolith xử lý xác thực, thực đơn, giỏ hàng, đơn hàng, thanh toán mô phỏng, tồn kho và POS (`:3001`). | `apps/api/Dockerfile`, `apps/api/src/app.module.ts`, `apps/api/src/{auth,products,categories,toppings,commerce,inventory,notifications}/` |
| **`postgres`** (`postgres:16-alpine` + `postgres_data`) | Cơ sở dữ liệu quan hệ `ACID` lưu trữ bền vững trên Docker named volume (cổng nội bộ `:5432`, không mở ra Internet). | `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/`, `compose.prod.yml` |
| **GitHub Actions & GHCR (`ghcr.io`)** | Pipeline CI/CD kiểm tra chất lượng (`lint`, `test`, `build`), đóng gói Docker image gắn thẻ `<commit-sha>` và đẩy lên Registry. | `.github/workflows/ci.yml`, `.github/workflows/cd.yml` |
| **Scripts Vận hành & Kiểm tra sau phát hành** | Khóa triển khai, sao lưu `pg_dump`, kiểm soát `prisma migrate deploy`, tự động rollback image và chạy smoke test HTTPS. | `deploy/release.sh`, `deploy/smoke.mjs`, `docs/deployment.md` |
| **Gmail SMTPS (`smtp.gmail.com:465`)** | Dịch vụ gửi mã xác thực OTP 6 chữ số qua kết nối TLS tường minh khi đăng ký tài khoản. | `apps/api/src/auth/email.service.ts` |
