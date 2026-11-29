# ADR-004: Triển khai Container hóa trên AWS EC2 với Caddy Auto-TLS và GHCR gắn thẻ SHA

- **Trạng thái**: Đã chấp nhận (Accepted)
- **Ngày**: 2026-11-29

## Bối cảnh
Môi trường production yêu cầu phục vụ người dùng qua HTTPS hợp lệ, cô lập cơ sở dữ liệu PostgreSQL khỏi Internet công cộng, không để lộ bí mật trong kho mã nguồn/log CI, tự động kiểm tra sức khỏe sau phát hành và hỗ trợ quay lui (rollback) an toàn khi triển khai gặp sự cố.

## Quyết định
1. **Build trên CI, chạy trên EC2**: GitHub Actions biên dịch, kiểm thử và đóng gói Docker image `linux/amd64` cho `web` và `api` gắn thẻ chính xác theo `<commit-sha>`, đẩy lên **GitHub Container Registry (`ghcr.io`)**, giúp máy chủ AWS EC2 nhỏ không bị quá tải RAM/CPU lúc build.
2. **Cô lập mạng nội bộ Docker (`internal` bridge)**: Chỉ duy nhất container **`caddy` (`Caddy 2`)** mở cổng `80/443` ra ngoài để cấp chứng chỉ TLS tự động và định tuyến `/* → web:3000`, `/api/* → api:3001`; các container `web`, `api` và `postgres` (`:5432`, gắn persistent volume `postgres_data`) hoàn toàn ẩn khỏi mạng công cộng.
3. **Phát hành có kiểm soát (`deploy/release.sh` & `deploy/smoke.mjs`)**: Lưu lại mã image phiên bản cũ trước khi cập nhật; chờ health check nội bộ và chạy smoke test HTTPS đầu-cuối. Nếu ứng dụng mới lỗi khi chưa thay đổi schema CSDL, script tự động khôi phục lại cặp image cũ ổn định.

## Hệ quả & Trade-off
- **Tích cực**: Chi phí hạ tầng tối ưu, bảo mật lớp mạng chặt chẽ, truy vết chính xác phiên bản đang chạy tới từng commit Git và có cơ chế rollback rõ ràng.
- **Hạn chế**: Triển khai trên một máy chủ EC2 đơn lẻ chưa có cân bằng tải đa máy chủ; rủi ro mất dữ liệu được giảm thiểu nhờ persistent volume và bản sao lưu `pg_dump` tự động trước mỗi lần migrate.
