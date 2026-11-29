# BrewLite — Hệ thống Đặt Đồ uống & Quản lý Cửa hàng

Dự án môn **Công nghệ Phần mềm (Assignment 2 — Requirements to Deployment)**: phát triển trọn vẹn từ khai thác yêu cầu, mô hình hóa UML, thiết kế kiến trúc đến hiện thực qua 2 Sprint (`Next.js` + `NestJS` + `PostgreSQL`), thiết lập CI/CD và triển khai Production bằng `Docker`.

- **Repository**: `https://github.com/NgocGiau-spec/brewlite`
- **Công nghệ cốt lõi**:
  - **Frontend (`apps/web`)**: `Next.js 16` (App Router, Mobile-First / PWA), `React 19`, `TypeScript`, `Tailwind CSS 4`, `Vitest`.
  - **Backend (`apps/api`)**: `NestJS 12` (Modular Monolith), `Prisma 6`, `PostgreSQL 16`, `Jest`, `oxlint`.
  - **Hạ tầng & CI/CD**: `Docker Compose`, `Caddy 2` (Reverse Proxy & Auto-TLS), `GitHub Actions`, `GHCR`, `AWS EC2`.

---

## 1. Cấu trúc Repository (Monorepo)

```text
brewlite/
├── apps/
│   ├── web/                    # Frontend Next.js mobile-first / PWA
│   └── api/                    # Backend NestJS REST API & Prisma ORM
├── docs/
│   ├── requirements/           # Task 1: Bối cảnh, SRS rút gọn, Đặc tả Use-Case
│   ├── diagrams/               # Task 2 & 3.2: Bộ sơ đồ UML (.vpd/.puml + .svg/.png)
│   ├── architecture/           # Task 3.1: Mô tả kiến trúc & các quyết định ADR
│   ├── product-backlog.md      # Task 4.1: Product Backlog Sprint 1 & Sprint 2 + DoD
│   ├── deployment.md           # Task 3.2: Hướng dẫn triển khai & vận hành Production
│   └── README.md               # Task 4.2: Quy chế quản lý phiên bản tài liệu
├── tests/                      # Kiểm thử tích hợp & End-to-End (Sprint 2)
├── .github/workflows/          # Pipeline CI (Task 4.4) & CD (Task 5.3)
├── .env.example                # Mẫu biến môi trường (không chứa bí mật)
├── .gitignore                  # Quy tắc loại trừ tệp nhạy cảm & build artifacts
└── README.md                   # Tài liệu tổng quan dự án
```

---

## 2. Chiến lược Quản lý Nhánh (Branching) & Pull Request

1. **Nhánh chính (`main`)**: Luôn ở trạng thái ổn định; không commit thẳng lên `main`. Mọi thay đổi tài liệu, sơ đồ, mã nguồn và cấu hình đều phải đi qua **Pull Request (PR)** và vượt qua kiểm tra **CI** trước khi hợp nhất (merge).
2. **Quy tắc đặt tên nhánh làm việc**:
   - `docs/<ten-nhiem-vu>`: Khai thác yêu cầu, cập nhật sơ đồ UML, tài liệu kiến trúc/ADR.
   - `feat/<ten-chuc-nang>`: Phát triển tính năng mới trong Sprint 1 và Sprint 2.
   - `fix/<ten-loi>`: Sửa lỗi logic, giao diện hoặc cấu hình.
   - `ci/<ten-pipeline>` / `chore/<ten-cong-viec>`: Thiết lập hạ tầng dự án, CI/CD, dọn dẹp kho mã.
3. **Quy trình tích hợp PR**:
   `Tạo nhánh từ main → Thực hiện & tự kiểm thử local → Commit chuẩn quy ước → Mở PR mô tả rõ lý do/phạm vi → Chạy GitHub Actions CI (Install → Lint → Unit Test → Build) → Review & Merge vào main`.

---

## 3. Quy ước Đặt tên Commit (Conventional Commits)

Mỗi thông điệp commit tuân theo định dạng `<loại>(<phạm-vi>): <mô tả ngắn gọn>`:

- `feat(web|api)`: Bổ sung chức năng nghiệp vụ hoặc giao diện mới.
- `fix(web|api)`: Sửa lỗi phần mềm hoặc xử lý ngoại lệ.
- `docs(req|uml|arch|deploy)`: Thêm mới hoặc cập nhật tài liệu, sơ đồ, ADR (ghi rõ lý do khi thay đổi).
- `test(web|api|e2e)`: Bổ sung unit test, integration test hoặc E2E test.
- `ci(actions)`: Thiết lập hoặc điều chỉnh workflow GitHub Actions CI/CD.
- `chore(repo)`: Khởi tạo cấu trúc kho mã, cập nhật dependencies hoặc cấu hình công cụ.

---

## 4. Definition of Done (DoD)

Một hạng mục trong Sprint Backlog chỉ được công nhận **Hoàn thành (Done)** khi thỏa mãn đồng thời các điều kiện sau:

1. **Đúng yêu cầu & Tiêu chí chấp nhận**: Hiện thực khớp với mã `FR`/`NFR` trong [srs.md](docs/requirements/srs.md) và các sơ đồ UML/kiến trúc đã duyệt.
2. **Chất lượng mã nguồn**: Không còn lỗi cú pháp, kiểu dữ liệu (`TypeScript`) hoặc vi phạm quy tắc `lint` ở cả `apps/web` và `apps/api`.
3. **Kiểm thử tự động đạt**: Có kiểm thử tương ứng với chức năng và toàn bộ bộ test hiện hữu chạy xanh (`Unit Test` ở Sprint 1; bổ sung `Integration` & `E2E` ở Sprint 2).
4. **Build thành công & Không lộ Secret**: Ứng dụng build production thành công; tuyệt đối không commit tệp `.env`, mật khẩu, khóa JWT hay SSH key vào Git.
5. **Đồng bộ tài liệu & Hợp nhất qua PR**: Tài liệu/sơ đồ liên quan được cập nhật nhất quán; thay đổi được mở Pull Request có mô tả rõ ràng, vượt qua pipeline CI và merge sạch vào `main`.

---

## 5. Thiết lập Môi trường Phát triển Nhanh

1. Sao chép tệp cấu hình mẫu `.env.example` sang `apps/api/.env` và `apps/web/.env.local`, điền giá trị cục bộ phù hợp.
2. Cài đặt phụ thuộc và chạy kiểm tra tại từng ứng dụng (`apps/api` và `apps/web`) theo hướng dẫn chi tiết ở từng Sprint và trong [docs/deployment.md](docs/deployment.md).
3. Xem chi tiết phân chia công việc hai giai đoạn tại [docs/product-backlog.md](docs/product-backlog.md).
