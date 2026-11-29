# BrewLite - Hệ thống Đặt Đồ uống & Quản lý Cửa hàng (v1.0.0)

Hệ thống đặt đồ uống trực tuyến theo định hướng **Mobile-First / PWA** kết hợp bán hàng tại quầy (**Counter POS**) và quản trị vận hành cửa hàng, phát triển xuyên suốt từ đặc tả yêu cầu đến triển khai Production trong khuôn khổ **Assignment 2 - Môn Công nghệ Phần mềm**.

---

## 1. Liên kết hệ thống & hồ sơ Dự án

- **Repository GitHub**: https://github.com/NgocGiau-spec/brewlite
- **Frontend Production (HTTPS)**: https://brewlite-sgu.duckdns.org/
- **API Danh sách Sản phẩm**: https://brewlite-sgu.duckdns.org/api/products
- **API Health Check**: https://brewlite-sgu.duckdns.org/api/health
- **Hồ sơ Kỹ thuật trong `docs/`**:
  - **Task 1 (Yêu cầu)**: [context-and-scope.md](docs/requirements/context-and-scope.md) · [srs.md](docs/requirements/srs.md) · [usecase-checkout.md](docs/requirements/usecase-checkout.md)
  - **Task 2 & 3.2 (Sơ đồ UML)**: [docs/diagrams/](docs/diagrams/) (`usecase-overview`, `usecase-checkout`, `activity-checkout`, `sequence-checkout`, `class-domain`, `deployment-aws`)
  - **Task 3 (Kiến trúc & Vận hành)**: [overview.md](docs/architecture/overview.md) · [ADR 001–004](docs/architecture/adr/) · [deployment.md](docs/deployment.md)
  - **Task 4 & 5 (Quản trị, Truy vết & Bàn giao)**: [product-backlog.md](docs/product-backlog.md) · [traceability-matrix.md](docs/traceability-matrix.md) · [RELEASE_NOTES_DRAFT.md](docs/delivery/RELEASE_NOTES_DRAFT.md) · [sprint-review-retrospective.md](docs/delivery/sprint-review-retrospective.md)

---

## 2. Yêu cầu môi trường

- **Node.js**: `>= 24.x` và `npm >= 10.x`
- **Docker Desktop** (hỗ trợ `Docker Compose v2`)

---

## 3. Hướng dẫn Chạy Hệ thống ở Local

### Cách 1 - Chạy nhanh toàn bộ hệ thống bằng Docker Compose (`web` + `api` + `postgres`)

```bash
git clone https://github.com/NgocGiau-spec/brewlite.git
cd brewlite

# 1. Khởi dựng đồng bộ PostgreSQL 16 (:5433), NestJS API (:3001) và Next.js Web (:3000)
docker compose up -d --build

# 2. Áp dụng Prisma migrations và nạp dữ liệu mẫu ban đầu
cd apps/api
npm ci
DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npx prisma migrate deploy
DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npm run prisma:seed

# 3. Kiểm tra trạng thái dịch vụ
curl http://localhost:3001/api/health
```
Sau khi hoàn tất, mở trình duyệt tại **`http://localhost:3000`** (Thực đơn: `http://localhost:3000/menu`).

### Cách 2 - Chạy chế độ phát triển (`Hot Reload`) cho từng ứng dụng

1. Khởi động cơ sở dữ liệu: `docker compose up -d postgres`
2. Sao chép `.env.example` thành `apps/api/.env` và `apps/web/.env.local` (cập nhật `JWT_SECRET` ngẫu nhiên tối thiểu 32 ký tự; tùy chọn cấu hình `SMTP_USER` / `SMTP_PASS` Gmail App Password nếu cần gửi email thật - ở chế độ dev nếu để trống hệ thống sẽ in mã OTP ra console API).
3. Chạy Backend (`http://localhost:3001/api`):
   ```bash
   cd apps/api
   npm ci
   npx prisma migrate deploy
   npm run prisma:seed
   npm run start:dev
   ```
4. Chạy Frontend (`http://localhost:3000`):
   ```bash
   cd apps/web
   npm ci
   npm run dev
   ```

---

## 4. Hướng dẫn kiểm thử (Unit, Integration, E2E & Deploy Safety) và Build

```bash
# 1. Kiểm tra Lint, Unit Test & Build cho Frontend (Vitest - 43 files / 216 tests)
cd apps/web
NEXT_PUBLIC_API_URL="http://localhost:3001/api" npm run lint
NEXT_PUBLIC_API_URL="http://localhost:3001/api" npm test
NEXT_PUBLIC_API_URL="http://localhost:3001/api" npm run build

# 2. Kiểm tra Lint, Unit Test & Build cho Backend (Jest - 23 suites / 125 tests)
cd ../api
DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npm run lint
DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npm test
DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npm run build

# 3. Kiểm thử tích hợp HTTP/PostgreSQL (cần bật container postgres ở cổng 5433)
DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npm run test:e2e

# 4. Kiểm thử End-to-End trình duyệt (cần bật frontend tại http://localhost:3000)
STAGE2_BROWSER=1 FRONTEND_E2E_URL="http://localhost:3000" DATABASE_URL="postgresql://brewlite_user:brewlite_password@localhost:5433/brewlite_db?schema=public" npm run test:stage2

# 5. Kiểm thử an toàn kịch bản triển khai & Smoke Test (từ thư mục gốc)
cd ../..
node --check deploy/smoke.mjs
```

---

## 5. Quy trình triển khai Production (CD) và Rollback

### 5.1. Tự động hóa qua GitHub Actions (`cd.yml`)
1. Khi đẩy Git tag phiên bản (`v*`, ví dụ `v1.0.0`) hoặc kích hoạt `workflow_dispatch` trên nhánh `main`, pipeline `.github/workflows/cd.yml` thực hiện tuần tự:
   `Quality Gate (ci.yml) → Đóng gói image linux/amd64 gắn thẻ <commit-sha> → Push lên GHCR (ghcr.io/ngocgiau-spec/brewlite/{api,web}:<sha>) → Chờ phê duyệt GitHub Environment production → SSH sang AWS EC2 chạy deploy/release.sh → Kiểm tra HTTPS bằng deploy/smoke.mjs`.
2. Trên máy chủ EC2 (`/home/ubuntu/brewlite`), tệp bí mật `deploy/.env.production` (`chmod 600`) được quản lý tách biệt khỏi Git; chỉ container `caddy` mở cổng `80/443`, còn `web`, `api` và `postgres` (`postgres_data`) nằm hoàn toàn trong mạng nội bộ `internal`.

### 5.2. Cơ chế an toàn Migration & hướng dẫn Rollback
- **Trước khi chạy migration**: `deploy/release.sh` chặn triển khai nếu có migration mới mà chưa bật cờ phê duyệt `allow_migrations=true`; khi được duyệt, script tự động sao lưu `pg_dump -Fc` vào `deploy/backups/` và xác thực danh mục bằng `pg_restore --list` trước khi thực thi `prisma migrate deploy`.
- **Rollback tự động**: Nếu phiên bản ứng dụng mới không vượt qua kiểm tra sức khỏe khi chưa can thiệp schema CSDL, `release.sh` tự động khôi phục lại cặp image ổn định trước đó.
- **Rollback thủ công về một phiên bản `<prev-sha>` tương thích schema**:
  ```bash
  cd /home/ubuntu/brewlite
  API_IMAGE=ghcr.io/ngocgiau-spec/brewlite/api:<prev-sha> \
  WEB_IMAGE=ghcr.io/ngocgiau-spec/brewlite/web:<prev-sha> \
  docker compose -f compose.prod.yml up -d --no-build api web
  node deploy/smoke.mjs "https://brewlite-sgu.duckdns.org"
  ```

---

## 6. Quy trình quản lý Nhánh, Commit & Definition of Done

- **Chiến lược nhánh**: Mọi thay đổi (`docs/*`, `feat/*`, `fix/*`, `test/*`, `ci/*`, `chore/*`) tích hợp vào `main` qua **Pull Request** có kiểm soát bởi Branch Protection và 4 cổng kiểm tra tự động của `ci.yml`.
- **Conventional Commits**: `feat`, `fix`, `docs`, `test`, `ci`, `chore`.
- **Definition of Done**: Thỏa mãn tiêu chí chấp nhận trong SRS, đồng bộ tài liệu/sơ đồ UML, vượt qua 100% kiểm tra `lint` + `test` + `build`, không lộ thông tin nhạy cảm và hợp nhất sạch qua PR.
