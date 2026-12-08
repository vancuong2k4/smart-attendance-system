# Quản Lý Tài Sản & Cấp Phát Thiết Bị Nhân Sự (HR Asset & Equipment Tracking)

Tài liệu kỹ thuật và hướng dẫn vận hành module Quản lý Tài sản, Cấp phát Thiết bị (Laptop, Điện thoại, Thẻ từ, Đồng phục) và Quy trình Thu hồi khi nhân sự nghỉ việc trong Hệ thống Điểm danh Thông minh (Smart Attendance System).

---

## 1. Tổng quan tính năng

1. **Quản lý Kho Tài sản Doanh nghiệp (`Asset`)**:
   - Phân loại theo 6 nhóm danh mục (`AssetCategory`): `LAPTOP`, `PHONE`, `ACCESS_CARD`, `UNIFORM`, `PERIPHERAL`, `OTHER`.
   - Theo dõi 5 trạng thái vòng đời (`AssetStatus`): `AVAILABLE` (Sẵn sàng cấp phát), `ASSIGNED` (Đang giao nhân viên), `MAINTENANCE` (Đang bảo trì), `LOST` (Thất lạc), `RETIRED` (Đã thanh lý).
   - Lưu trữ đầy đủ thông số kỹ thuật (Hãng, Model, Số Serial S/N), Giá mua, Ngày mua và Hạn bảo hành.

2. **Quy trình Bàn giao & Thu hồi Minh bạch (`AssetAssignment`)**:
   - **Bàn giao (`POST /api/assets/[id]/assign`)**: Ghi nhận người nhận, ngày bàn giao, tình trạng thiết bị khi giao (`conditionOut`), tự động chuyển trạng thái tài sản sang `ASSIGNED`.
   - **Thu hồi (`POST /api/assets/[id]/return`)**: Ghi nhận ngày thu hồi, tình trạng khi trả (`conditionIn`) và trạng thái kho tiếp theo (`AVAILABLE`, `MAINTENANCE`, `LOST`, `RETIRED`).

3. **Thông báo & Webhook Đa kênh**:
   - Tự động gửi In-app Notification cho nhân viên khi được bàn giao hoặc thu hồi tài sản.
   - Kích hoạt sự kiện Webhook `ASSET_ASSIGNED` đến Telegram, Discord, Zalo OA.

---

## 2. Danh mục API Endpoints

| Phương thức | Endpoint | Mô tả | Quyền hạn |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/assets` | Lấy danh sách tài sản theo bộ lọc & RBAC | All (Scoped) |
| `POST` | `/api/assets` | Thêm mới tài sản vào kho | Admin, HR |
| `GET` | `/api/assets/[id]` | Xem chi tiết tài sản & lịch sử bàn giao | All (Scoped) |
| `PATCH` | `/api/assets/[id]` | Cập nhật thông tin tài sản | Admin, HR |
| `DELETE` | `/api/assets/[id]` | Xóa tài sản | Super Admin |
| `POST` | `/api/assets/[id]/assign` | Bàn giao tài sản cho nhân viên | Admin, HR |
| `POST` | `/api/assets/[id]/return` | Thu hồi tài sản về kho | Admin, HR |
| `GET` | `/api/assets/metrics` | Thống kê số lượng & tổng giá trị tài sản | All (Scoped) |

---

## 3. Kiểm thử Tự động

Chạy bộ test tự động tại `tests/assets.test.ts`:
```bash
pnpm vitest run tests/assets.test.ts
```
