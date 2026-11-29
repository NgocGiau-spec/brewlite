# Release Notes — BrewLite v1.0.0 (Task 5.4)

- **Phiên bản**: `v1.0.0`
- **Repository**: `https://github.com/NgocGiau-spec/brewlite`
- **Môi trường Production**: `https://brewlite-sgu.duckdns.org`
- **Health Check API**: `https://brewlite-sgu.duckdns.org/api/health`

---

## 1. Tóm tắt Phát hành

Phiên bản **BrewLite v1.0.0** hoàn thiện toàn bộ chu trình kỹ nghệ phần mềm từ đặc tả yêu cầu (SRS, Use-Case), mô hình hóa hệ thống (Activity, Sequence, Domain Class, Deployment Diagram), thiết kế kiến trúc phân lớp/Modular Monolith (4 ADR) đến hiện thực qua 2 Sprint, kiểm thử tự động đa tầng và thiết lập đường ống CI/CD triển khai lên AWS EC2.

## 2. Các Tính năng Chính Bàn giao

1. **Thực đơn & Chi tiết đồ uống Mobile-First / PWA (`FR-01`..`FR-04`)**: Duyệt danh mục, tìm kiếm không dấu, phân trang, xem chi tiết món, chọn kích cỡ (`Size` quản lý tồn kho SKU) và nhiều loại `Topping`, xử lý tường minh các trạng thái `loading`, `empty`, `error`.
2. **Giỏ hàng & Định giá chuẩn phía Server (`FR-05`, `FR-06`, `FR-11`)**: Đồng bộ giỏ tạm sau khi đăng nhập, kiểm tra phiên bản giỏ hàng (`version`), áp dụng mã giảm giá và quy đổi điểm thành viên (`1 điểm = 100 đồng`) với nguyên tắc bảo toàn **mức thanh toán tối thiểu `10.000 đồng`**.
3. **Xác thực Email OTP & Phân quyền RBAC (`FR-07`..`FR-09`)**: Đăng ký mật khẩu băm `bcrypt`, xác thực mã OTP 6 chữ số qua `Gmail SMTPS (:465)`, duy trì phiên Access JWT + Refresh Session xoay vòng trên cookie `HttpOnly` cho 3 vai trò `CUSTOMER`, `STAFF`, `ADMIN`.
4. **Đặt đơn giữ tồn 10 phút & Thanh toán Ví/Thẻ mô phỏng (`FR-10`, `FR-12`..`FR-15`)**: Giao dịch `SERIALIZABLE` kết hợp khóa dòng `FOR UPDATE` chống âm tồn kho; thanh toán Ví/Thẻ mô phỏng chống gửi trùng bằng `Idempotency-Key` (`SUCCESS` / `FAILED` / `UNKNOWN`, thử lại tối đa 3 lần) kèm cổng mở rộng `VNPay Sandbox`.
5. **Theo dõi đơn, Hủy/Hoàn tiền mô phỏng & Vận hành Quầy/Quản trị (`FR-16`..`FR-21`)**: Lịch sử đơn hàng, thông báo trạng thái, hủy đơn trước `PREPARING` tự động hoàn trả tồn kho/điểm/lượt mã; màn hình pha chế & bán hàng tại quầy (`Counter POS` / `CashShift`) cho `STAFF`; quản trị thực đơn, tồn kho, khuyến mãi, người dùng và thống kê cho `ADMIN`.

## 3. Chất lượng Kiểm thử & Hạ tầng CI/CD

- **Unit Test**: `43/43` test files (`216/216` tests) ở Frontend (`Vitest`) và `23/23` test suites (`125/125` tests) ở Backend (`Jest`).
- **Integration & E2E Test**: Kiểm thử tích hợp HTTP/PostgreSQL cô lập và kịch bản E2E trình duyệt đầu-cuối (`stage2-checkout.e2e-spec.ts`), cùng `6/6` bài kiểm thử an toàn triển khai (`deploy-release.test.cjs`, `deploy-smoke.test.cjs`).
- **An toàn Vận hành & Rollback**: Đóng gói Docker image gắn `<commit-sha>` lên GHCR, cô lập PostgreSQL trong mạng nội bộ Docker sau Caddy Auto-TLS, sao lưu `pg_dump` kiểm chứng trước khi chạy `prisma migrate deploy` và tự động rollback image khi lỗi khởi chạy ứng dụng.
