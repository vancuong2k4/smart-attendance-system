# Quản Lý Đơn Công Tác & Chấm Công Lưu Động (Business Trips & Field GPS Attendance)

Tài liệu kỹ thuật cho module Quản lý Đơn Công tác, Dự toán Công tác phí, Phê duyệt Đa cấp và Chấm công GPS Lưu động ngoài phạm vi chi nhánh trong Hệ thống Điểm danh Thông minh (Smart Attendance System).

---

## 1. Tổng quan tính năng

1. **Đăng Ký & Phê Duyệt Đơn Công Tác (`BusinessTrip`)**:
   - Nhân viên tạo đơn công tác kèm địa điểm, khách hàng/đối tác, thời gian và dự toán công tác phí.
   - Quy trình trạng thái (`TripStatus`): `PENDING` $\rightarrow$ `APPROVED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `COMPLETED` (hoặc `REJECTED` / `CANCELLED`).
2. **Chấm Công Lưu Động GPS (`FieldCheckIn`)**:
   - Chỉ khi đơn công tác được phê duyệt (`APPROVED` hoặc `IN_PROGRESS`), nhân viên mới có thể thực hiện Check-in GPS tại điểm gặp khách hàng.
   - Hệ thống tự động ghi nhận tọa độ `latitude`/`longitude`, địa chỉ thực tế, ghi chú hiện trường và chuyển trạng thái chuyến công tác sang `IN_PROGRESS`.
3. **Thông Báo & Webhook Đa Kênh**:
   - Phát In-App Notification đến quản lý khi có đơn mới và thông báo cho nhân viên khi được duyệt/từ chối.
   - Kích hoạt sự kiện Webhook `BUSINESS_TRIP_UPDATED` đến Telegram, Discord, Zalo OA.

---

## 2. Danh mục API Endpoints

| Phương thức | Endpoint | Mô tả | Quyền hạn |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/business-trips` | Lấy danh sách đơn công tác theo RBAC | All (Scoped) |
| `POST` | `/api/business-trips` | Nộp đơn công tác mới | All |
| `GET` | `/api/business-trips/[id]` | Xem chi tiết đơn & lịch sử Check-in GPS | All (Scoped) |
| `PATCH` | `/api/business-trips/[id]` | Cập nhật thông tin đơn công tác | All (Scoped) |
| `DELETE` | `/api/business-trips/[id]` | Hủy/Xóa đơn công tác | All (Scoped) |
| `POST` | `/api/business-trips/[id]/approve` | Duyệt, từ chối hoặc hoàn thành quyết toán | Admin, HR |
| `POST` | `/api/business-trips/[id]/field-checkin` | Chấm công GPS lưu động ngoài chi nhánh | Owner |
| `GET` | `/api/business-trips/metrics` | Thống kê số lượng đơn & dự toán chi phí | All (Scoped) |

---

## 3. Kiểm thử Tự động

Chạy bộ test tại `tests/business-trips.test.ts`:
```bash
pnpm vitest run tests/business-trips.test.ts
```
