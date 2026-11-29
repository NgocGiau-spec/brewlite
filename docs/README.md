# Danh mục & Quy chế Quản lý Tài liệu Dự án (Task 4.2)

Toàn bộ tạo phẩm phân tích yêu cầu (Task 1), mô hình hóa UML (Task 2) và thiết kế kiến trúc – triển khai (Task 3) của **BrewLite** được quản lý phiên bản tập trung trong thư mục `docs/` của kho mã nguồn.

---

## 1. Cấu trúc Lưu trữ Tài liệu

| Thư mục / Tệp | Giai đoạn | Tạo phẩm lưu trữ |
| :--- | :---: | :--- |
| [requirements/context-and-scope.md](requirements/context-and-scope.md) | Task 1.1 | Bối cảnh nghiệp vụ, bảng Stakeholder, In-scope / Out-of-scope, giả định, ràng buộc và rủi ro ban đầu. |
| [requirements/srs.md](requirements/srs.md) | Task 1.2 | Tài liệu đặc tả yêu cầu rút gọn (`FR-01..FR-20`, `NFR-01..NFR-10`), mức ưu tiên MoSCoW và tiêu chí chấp nhận. |
| [requirements/usecase-checkout.md](requirements/usecase-checkout.md) | Task 1.3 | Đặc tả chi tiết Use-Case trọng tâm **Đặt và thanh toán đơn hàng** (luồng chính, thay thế, ngoại lệ). |
| [diagrams/](diagrams/) | Task 1.2, 1.3, 2.1–2.3, 3.2 | Bộ 5 sơ đồ UML gồm cả tệp nguồn (`.vpd` / `.puml`) và ảnh kết xuất (`.svg` / `.png`): `usecase-overview`, `usecase-checkout`, `activity-checkout`, `sequence-checkout`, `class-domain`, `deployment-aws`. |
| [architecture/overview.md](architecture/overview.md) & [architecture/adr/](architecture/adr/) | Task 3.1 | Mô tả kiến trúc phân lớp kết hợp Modular Monolith (C4), bảng truy vết container – mã nguồn và 4 bản ghi quyết định kiến trúc (`ADR-001` đến `ADR-004`). |
| [deployment.md](deployment.md) | Task 3.2 | Hướng dẫn triển khai Local / CI / Production AWS EC2, biến môi trường, health check, log, migration và rollback. |
| [product-backlog.md](product-backlog.md) | Task 4.1 | Product Backlog phân chia Sprint 1 & Sprint 2 và Definition of Done. |

---

## 2. Quy tắc Kiểm soát Thay đổi Tài liệu

1. **Không chỉnh sửa trực tiếp trên `main`**: Mọi bổ sung hoặc điều chỉnh đối với yêu cầu (`SRS`, `Use-Case`), sơ đồ UML hoặc kiến trúc (`ADR`, `Deployment`) bắt buộc thực hiện trên nhánh riêng và mở **Pull Request** ghi rõ **lý do thay đổi** cùng **phạm vi ảnh hưởng**.
2. **Bảo toàn cặp tệp sơ đồ**: Mỗi khi cập nhật nội dung sơ đồ UML, bắt buộc cập nhật đồng thời cả **tệp nguồn** (`.vpd` / `.puml`) lẫn **tệp ảnh kết xuất** (`.svg` / `.png`) trong cùng một commit/PR để tránh lệch phiên bản.
3. **Kiểm tra chéo liên giai đoạn**: Mọi thay đổi quy tắc nghiệp vụ phải được rà soát đồng bộ xuyên suốt từ `SRS → Use-Case → Activity / Sequence / Class Diagram → Kiến trúc / Code → Kiểm thử`.
