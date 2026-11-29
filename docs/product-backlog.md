# Product Backlog & Kế hoạch Sprint — BrewLite (Task 4.1)

Tài liệu này phân rã các yêu cầu chức năng (`FR`) và phi chức năng (`NFR`) từ [SRS rút gọn](requirements/srs.md) thành **Product Backlog** thực thi qua **2 Sprint**, kèm mục tiêu từng Sprint và tiêu chí hoàn thành (**Definition of Done**).

---

## 1. Sprint 1 — Nền tảng Kỹ thuật, Quản trị Tài liệu, CI & Menu MVP

- **Sprint Goal**: Thiết lập chuẩn kho mã nguồn monorepo, quản lý phiên bản toàn bộ tài liệu phân tích – thiết kế (Task 1–3), xây dựng pipeline Continuous Integration chặn lỗi tự động và bàn giao phiên bản **MVP đầu tiên chạy được cho luồng xem thực đơn**.

| Mã hạng mục | Hạng mục công việc (User Story / Task) | Liên kết SRS | Ưu tiên (MoSCoW) | Trạng thái mục tiêu Sprint 1 |
| :--- | :--- | :--- | :---: | :---: |
| **S1-01** | Khởi tạo cấu trúc monorepo (`apps/web`, `apps/api`, `docs`, `tests`), `.gitignore`, `.env.example`, `README.md`, quy ước branch/PR/commit và DoD. | `NFR-08`, `NFR-09` | Must | Planned → Done (Task 4.1) |
| **S1-02** | Đưa toàn bộ tạo phẩm Task 1–3 (bối cảnh, SRS, đặc tả use-case, 4 loại sơ đồ UML, mô tả kiến trúc & 4 ADR) vào `docs/` qua PR có kiểm soát phiên bản. | Toàn bộ baseline | Must | Done (Task 1–3 & 4.2) |
| **S1-03** | Thiết kế lược đồ Prisma ban đầu cho danh mục & sản phẩm (`Category`, `Product`, `Size`, `Topping`), migration khởi tạo và script seed dữ liệu mẫu đồ uống. | `FR-01`, `FR-02`, `FR-03` | Must | Planned → Done (Task 4.3) |
| **S1-04** | Hiện thực API NestJS `GET /api/products` (lọc danh mục, tìm kiếm, trạng thái còn hàng), `GET /api/products/:id` và `GET /api/health`. | `FR-01`, `FR-02`, `FR-03`, `NFR-01` | Must | Planned → Done (Task 4.3) |
| **S1-05** | Xây dựng màn hình thực đơn mobile-first bằng Next.js hiển thị danh sách món từ API thật, xử lý đủ 3 trạng thái `loading`, `empty` và `error`. | `FR-01`, `FR-02`, `NFR-06` | Must | Planned → Done (Task 4.3) |
| **S1-06** | Viết Unit Test tối thiểu cho API sản phẩm (`ProductsService` / `ProductsController`) và component giao diện thực đơn Next.js. | `FR-01`..`FR-03`, `NFR-09` | Must | Planned → Done (Task 4.3) |
| **S1-07** | Thiết lập GitHub Actions CI (`Install → Lint → Unit Test → Build`) chạy tự động khi mở PR và cấu hình chặn merge khi pipeline thất bại. | `NFR-09` | Must | Planned → Done (Task 4.4) |

---

## 2. Sprint 2 — Hoàn thiện Luồng Đặt hàng End-to-End, Kiểm thử, CD & Production

- **Sprint Goal**: Hiện thực trọn vẹn luồng nghiệp vụ từ chọn tùy chọn, giỏ hàng, xác thực OTP/JWT, đặt đơn giữ tồn 10 phút, thanh toán Ví/Thẻ mô phỏng đến theo dõi/vận hành đơn hàng; hoàn thiện bộ kiểm thử đa tầng (Unit + Integration + E2E), pipeline CD an toàn và triển khai lên môi trường Production HTTPS.

| Mã hạng mục | Hạng mục công việc (User Story / Task) | Liên kết SRS | Ưu tiên (MoSCoW) | Trạng thái mục tiêu Sprint 2 |
| :--- | :--- | :--- | :---: | :---: |
| **S2-01** | Chi tiết sản phẩm, chọn kích cỡ (`Size`) bắt buộc, chọn nhiều `Topping` và ghi chú pha chế. | `FR-03`, `FR-04` | Must | Backlog (Task 5.1) |
| **S2-02** | Quản lý giỏ hàng (cập nhật số lượng/xóa món, đồng bộ sau đăng nhập) và API tính tạm tính chuẩn phía server (`/api/cart/calculate`) áp mã giảm giá & điểm thưởng (bảo toàn sàn `10.000đ`). | `FR-05`, `FR-06`, `FR-07`, `FR-17`, `FR-18` | Must | Backlog (Task 5.1) |
| **S2-03** | Đăng ký email kèm xác thực OTP 6 số (`Gmail SMTPS :465`), đăng nhập mật khẩu `bcrypt`, cấp JWT/phiên cookie `HttpOnly` và phân quyền RBAC (`CUSTOMER`, `STAFF`, `ADMIN`). | `FR-08`, `FR-09`, `NFR-03`, `NFR-04` | Must | Backlog (Task 5.1) |
| **S2-04** | Tạo đơn hàng `PENDING` trong giao dịch `SERIALIZABLE`, giữ chỗ tồn kho/lượt mã/điểm trong 10 phút (`OrderReservation`) và tự động thu hồi đơn quá hạn. | `FR-10`, `FR-11`, `NFR-05` | Must | Backlog (Task 5.1) |
| **S2-05** | Thanh toán **Ví/Thẻ mô phỏng** (`SUCCESS` / `FAILED` / `UNKNOWN`), chống gửi trùng bằng `Idempotency-Key`, thử lại tối đa 3 lần và tích điểm thưởng khi `PAID`. | `FR-12`, `FR-13`, `FR-18`, `NFR-05` | Must | Backlog (Task 5.1) |
| **S2-06** | Màn hình xác nhận đơn, lịch sử đơn, thông báo trạng thái, hủy đơn trước `PREPARING` (hoàn tiền mô phỏng), cùng phân hệ Nhân viên (`PREPARING → READY → COMPLETED`, Counter POS) & Quản trị viên. | `FR-14`, `FR-15`, `FR-16`, `FR-19`, `FR-20` | Must / Should | Backlog (Task 5.1) |
| **S2-07** | Hoàn thiện Unit Test nghiệp vụ cốt lõi, Integration Test tạo đơn/thanh toán trên PostgreSQL thật, ít nhất 1 E2E Test đầu-cuối và `docker-compose.yml` chạy full-stack ở local. | `NFR-07`, `NFR-08`, `NFR-09` | Must | Backlog (Task 5.2) |
| **S2-08** | Xây dựng pipeline CD (`cd.yml` + `deploy/release.sh` + `deploy/smoke.mjs`): đẩy image gắn `<commit-sha>` lên GHCR, triển khai qua SSH Secrets lên AWS EC2, chạy `prisma migrate deploy` có backup và tự động rollback khi lỗi. | `NFR-08`, `NFR-09`, `NFR-10` | Must | Backlog (Task 5.3) |
| **S2-09** | Nghiệm thu Production HTTPS, lập ma trận truy vết `docs/traceability-matrix.md`, phát hành Git Release/Tag, viết Sprint Review & Sprint Retrospective. | Toàn bộ `FR` & `NFR` | Must | Backlog (Task 5.4 & 8.1) |

---

## 3. Definition of Done (Tiêu chuẩn Hoàn thành Hạng mục)

1. **Nghiệp vụ & Thiết kế**: Thỏa mãn đầy đủ tiêu chí chấp nhận trong SRS, không mâu thuẫn với Use-Case, Activity, Sequence, Class và Deployment Diagram.
2. **Kiểm tra tĩnh & Biên dịch**: Chạy đạt `npm run lint` và `npm run build` trên cả `apps/api` và `apps/web`.
3. **Kiểm thử tự động**: Toàn bộ bài kiểm thử đơn vị/tích hợp liên quan vượt qua 100% cả ở môi trường local lẫn trên GitHub Actions CI.
4. **An toàn cấu hình**: Không chứa thông tin nhạy cảm cứng trong mã nguồn, tệp cấu hình hay nhật ký CI/CD.
5. **Quản trị thay đổi**: Tích hợp vào `main` duy nhất qua Pull Request có mô tả rõ mục tiêu, phạm vi thay đổi và bằng chứng kiểm tra xanh.
