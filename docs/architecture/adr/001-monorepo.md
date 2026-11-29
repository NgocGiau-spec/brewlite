# ADR-001: Tổ chức mã nguồn theo cấu trúc Monorepo

- **Trạng thái**: Đã chấp nhận (Accepted)
- **Ngày**: 2026-11-29

## Bối cảnh
Dự án BrewLite bao gồm ứng dụng frontend (`Next.js`), ứng dụng backend (`NestJS`), lược đồ cơ sở dữ liệu (`Prisma`), kịch bản triển khai (`Docker`, `Caddy`) và bộ tài liệu kỹ thuật xuyên suốt từ Task 1 đến Task 5 (SRS, sơ đồ UML, ADR, ma trận truy vết). Nếu tách thành nhiều repository riêng lẻ, việc đồng bộ thay đổi hợp đồng API với giao diện, kiểm tra CI trên cùng một Pull Request và đối chiếu truy vết đầu-cuối sẽ dễ lệch phiên bản.

## Quyết định
Tổ chức toàn bộ dự án trong một **Monorepo** duy nhất (`NgocGiau-spec/brewlite`) với bố cục chuẩn:
- `apps/web/`: Ứng dụng frontend Next.js mobile-first/PWA.
- `apps/api/`: Ứng dụng backend NestJS và Prisma schema/migrations.
- `docs/`: Toàn bộ tài liệu yêu cầu (`requirements/`), sơ đồ UML (`diagrams/`), kiến trúc (`architecture/`), hướng dẫn triển khai (`deployment.md`) và ma trận truy vết (`traceability-matrix.md`).
- `deploy/`, `compose.prod.yml`, `docker-compose.yml`, `.github/workflows/`: Hạ tầng đóng gói và tự động hóa CI/CD.

## Hệ quả & Trade-off
- **Tích cực**: Một Pull Request có thể cập nhật đồng bộ từ tài liệu, backend API, frontend UI đến kiểm thử tự động; CI kiểm chứng tính tương thích toàn cục tại cùng một commit SHA.
- **Hạn chế & Giảm thiểu**: Thời gian chạy CI có thể tăng khi dự án lớn lên; được giảm thiểu bằng cách tách các job kiểm tra `web` và `api` chạy song song trên GitHub Actions và đóng gói `Dockerfile` độc lập cho từng ứng dụng.
