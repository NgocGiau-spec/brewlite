# Báo cáo Sprint Review & Sprint Retrospective — BrewLite (Task 5.4)

---

## 1. Sprint Review (Tổng kết Sản phẩm qua 2 Sprint)

### 1.1. Sprint 1 — Nền tảng Kỹ thuật, Tài liệu, CI & Menu MVP
- **Mục tiêu đề ra**: Chuẩn hóa kho mã monorepo, hoàn thiện hồ sơ yêu cầu – mô hình hóa UML – kiến trúc (Task 1–3), dựng cổng chất lượng GitHub Actions CI và xây dựng MVP luồng xem thực đơn.
- **Kết quả đạt được (100% hạng mục `S1-01` → `S1-07` đạt DoD)**:
  - Hoàn thành đầy đủ SRS rút gọn, đặc tả Use-Case đặt hàng & thanh toán, 5 sơ đồ UML (Use-Case tổng quát, Use-Case chi tiết, Activity, Sequence, Domain Class, Deployment) và bộ 4 ADR kiến trúc qua các Pull Request độc lập.
  - Hiện thực API `GET /api/products`, `GET /api/products/:id`, `GET /api/health` và giao diện thực đơn Next.js mobile-first xử lý đủ `loading`, `empty`, `error`.
  - Kích hoạt Branch Protection kết hợp GitHub Actions CI (`Install → Lint → Unit Test → Build`) chặn tự động các PR vi phạm chất lượng.

### 1.2. Sprint 2 — Hoàn thiện Luồng End-to-End, Kiểm thử Đa tầng, CD & Bàn giao Production
- **Mục tiêu đề ra**: Hoàn thành luồng nghiệp vụ từ chọn tùy chọn, giỏ hàng, xác thực OTP/JWT, đặt đơn giữ tồn 10 phút, thanh toán Ví/Thẻ mô phỏng đến quản lý/theo dõi đơn; bổ sung kiểm thử tích hợp/E2E, pipeline CD an toàn và bàn giao môi trường Production HTTPS.
- **Kết quả đạt được (100% hạng mục `S2-01` → `S2-09` đạt DoD)**:
  - Hoàn thiện đồng bộ từ quy tắc nghiệp vụ (áp mã khuyến mãi + điểm thưởng giữ sàn thanh toán `10.000đ`, giao dịch `SERIALIZABLE` giữ tồn 10 phút, `Idempotency-Key`, hủy/hoàn tiền trước `PREPARING`) đến phân hệ `STAFF` (hàng đợi pha chế + POS tại quầy) và `ADMIN`.
  - Vượt qua toàn bộ `216` bài test frontend, `125` bài unit test backend, bộ integration test trên PostgreSQL thật, E2E trình duyệt đầu-cuối và `6/6` bài test an toàn triển khai.
  - Vận hành hệ thống thực tế qua HTTPS (`https://brewlite-sgu.duckdns.org`), cơ sở dữ liệu PostgreSQL cô lập nội bộ, không rò rỉ bí mật trong Git/CI log và hoàn thiện bảng truy vết hai chiều `docs/traceability-matrix.md`.

---

## 2. Sprint Retrospective (Nhìn lại Quy trình & Bài học Kinh nghiệm)

| Nhóm đánh giá | Nội dung ghi nhận thực tế |
| :--- | :--- |
| **Điểm làm tốt (What went well)** | 1. Tuân thủ nghiêm ngặt quy trình tuần tự `Yêu cầu → UML → Kiến trúc → Code → Kiểm thử`, giúp loại bỏ mâu thuẫn công thức tính giá và trạng thái đơn ngay từ khâu thiết kế.<br>2. Cổng chặn GitHub Actions CI trên mọi Pull Request giúp phát hiện sớm lỗi prerender động trên môi trường Linux (`Next.js cacheComponents`) và lỗi unit test trước khi gộp vào `main`.<br>3. Đóng gói Docker Compose và script `prisma migrate deploy` + `seed` giúp tái tạo môi trường kiểm thử độc lập nhanh chóng, nhất quán giữa Local và CI. |
| **Điểm cần cải thiện (What could be improved)** | 1. Lần build Docker image đa tầng đầu tiên trên máy cá nhân mất khoảng 3–4 phút do tải base image và biên dịch toàn bộ dependencies.<br>2. Khác biệt ký tự xuống dòng (`CRLF` trên Windows so với `LF` trên Linux) có nguy cơ gây lỗi cú pháp cho các tệp Bash script nếu không khai báo `.gitattributes` ngay từ đầu dự án. |
| **Hành động cải tiến (Action items)** | 1. Chuẩn hóa `.gitattributes` (`*.sh text eol=lf`) ngay từ bước khởi tạo kho mã nguồn cho các dự án đa nền tảng.<br>2. Tận dụng BuildKit layer caching trên GitHub Actions khi đóng gói image `linux/amd64` lên GHCR và bổ sung diễn tập khôi phục bản sao lưu `pg_dump` định kỳ trên môi trường staging. |
