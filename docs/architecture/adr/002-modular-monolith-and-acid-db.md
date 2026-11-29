# ADR-002: Chọn kiến trúc NestJS Modular Monolith kết hợp PostgreSQL ACID và Prisma Migrate

- **Trạng thái**: Đã chấp nhận (Accepted)
- **Ngày**: 2026-11-29

## Bối cảnh
Luồng đặt và thanh toán đơn hàng của BrewLite đòi hỏi kiểm tra và giữ chỗ đồng thời ba loại tài nguyên hữu hạn trong cửa sổ 10 phút: tồn kho theo kích cỡ (`Size.onHand / reserved`), lượt dùng mã khuyến mãi (`Promotion.usedCount / reservedCount`) và số dư điểm thành viên (`User.loyaltyPoints / reservedPoints`), đồng thời bảo toàn sàn thanh toán tối thiểu `10.000đ` và chống bán vượt tồn kho khi nhiều khách đặt cùng lúc.

## Quyết định
1. Xây dựng backend theo kiến trúc **Modular Monolith** trên `NestJS 12` (tách rõ `AuthModule`, `Products/Categories/Toppings`, `CommerceModule`, `NotificationsModule`), bên trong mỗi module phân lớp `Controller → Service → Prisma Data Access`.
2. Sử dụng một cụm **`PostgreSQL 16`** duy nhất với giao dịch mức cô lập **`SERIALIZABLE`**, khóa dòng **`SELECT ... FOR UPDATE`** và cột phiên bản lạc quan (`version`).
3. Quản lý thay đổi lược đồ bằng **`Prisma Migrate`**: chỉ dùng `prisma migrate deploy` trên production sau khi đã sao lưu `pg_dump -Fc` và kiểm chứng danh mục bản sao lưu.

## Hệ quả & Trade-off
- **Tích cực**: Đảm bảo tính nhất quán mạnh (`ACID`) cho tồn kho và tiền tệ mà không cần triển khai Saga/Outbox hay Message Broker phức tạp; vận hành nhẹ nhàng trên một máy chủ AWS EC2.
- **Hạn chế & Trade-off**: Chưa thể mở rộng ngang riêng lẻ từng module nghiệp vụ ở mức tiến trình độc lập; tuy nhiên ranh giới module chặt chẽ giúp dễ dàng tách dịch vụ vệ tinh trong tương lai khi lưu lượng vượt ngưỡng máy chủ đơn.
