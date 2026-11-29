# ADR-003: Cơ chế Thanh toán Ví/Thẻ Mô phỏng phía Server và Chống gửi trùng (Idempotency)

- **Trạng thái**: Đã chấp nhận (Accepted)
- **Ngày**: 2026-11-29

## Bối cảnh
Hệ thống cần mô phỏng đầy đủ trải nghiệm thanh toán không tiền mặt (Ví điện tử và Thẻ ngân hàng) phục vụ kiểm thử và nghiệm thu các kịch bản thành công, thất bại, thử lại (tối đa 3 lần trong 10 phút), mất kết nối mạng và hoàn tiền khi hủy đơn trước khi pha chế, mà không thu thập dữ liệu thẻ thật hoặc phát sinh giao dịch tiền thật.

## Quyết định
1. Cài đặt **Mock Payment Adapter** phía backend (`ENABLE_MOCK_PAYMENTS=true`) hỗ trợ phương thức `WALLET` và `CARD` (đồng thời giữ kiến trúc mở cho phép bật tùy chọn `VNPay Sandbox` qua biến cấu hình).
2. Áp dụng nguyên tắc **Server-Authoritative**: client chỉ gửi `method` và header `Idempotency-Key`; kết quả giao dịch (`SUCCESS`, `FAILED`, `UNKNOWN`) do backend quyết định tất định qua biến `MOCK_PAYMENT_OUTCOME`.
3. Lưu vết khóa chống trùng trong bảng `IdempotencyRecord` kết hợp chỉ mục duy nhất `payments_single_success_per_order` (`WHERE status = 'SUCCESS'`) trên PostgreSQL để đảm bảo mỗi đơn hàng không bao giờ bị trừ tiền hoặc cộng điểm thưởng hai lần khi mạng chập chờn.

## Hệ quả & Trade-off
- **Tích cực**: Cho phép kiểm thử tự động (integration & E2E) và trình diễn đầy đủ mọi nhánh trạng thái (`PAID`, `PAYMENT_FAILED`, `UNKNOWN`, `CANCELLED` kèm `Refund`) một cách an toàn, tất định, không phụ thuộc bên thứ ba.
- **Hạn chế**: Chưa thực hiện đối soát tài chính thực tế với ngân hàng; khi lên vận hành thương mại thật, chỉ cần bổ sung Adapter cổng thanh toán thực mà không phải sửa máy trạng thái `Order`/`Payment`.
