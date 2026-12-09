# Bảng Tin Nội Bộ & Khen Thưởng Kudos (Company Announcements & Peer-to-Peer Kudos)

Tài liệu kỹ thuật cho module Bảng tin Nội bộ (Company Announcements) và Tường Khen thưởng Đồng nghiệp (Peer-to-Peer Kudos) trong Hệ thống Điểm danh Thông minh (Smart Attendance System).

---

## 1. Tổng quan tính năng

1. **Bảng Tin Nội Bộ (`Announcement`)**:
   - Hỗ trợ 4 phân loại: `GENERAL` (Thông báo chung), `POLICY` (Chính sách & Quy định), `EVENT` (Sự kiện & Văn hóa), `URGENT` (Khẩn cấp).
   - Ghim thông báo quan trọng (`isPinned`), tự động ẩn theo ngày hết hạn (`expiresAt`), phân phạm vi toàn công ty hoặc riêng chi nhánh.
2. **Khen Thưởng Đồng Nghiệp (`Kudos`)**:
   - Nhân viên gửi lời cảm ơn kèm 5 - 50 điểm thưởng theo 5 danh hiệu: `TEAMWORK`, `INNOVATION`, `LEADERSHIP`, `CUSTOMER`, `DEDICATION`.
   - Chặn tự gửi điểm Kudos cho chính mình (`validateKudosTransfer`).
   - Bảng xếp hạng **Ngôi sao Kudos Tháng này** (`aggregateTopKudosReceivers`).
3. **Thông Báo & Webhook Đa Kênh**:
   - Phát In-App Notification tới nhân sự khi có thông báo mới hoặc nhận được Kudos.
   - Kích hoạt Webhook events `ANNOUNCEMENT_PUBLISHED` và `KUDOS_AWARDED`.

---

## 2. Danh mục API Endpoints

| Phương thức | Endpoint | Mô tả | Quyền hạn |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/announcements` | Lấy danh sách thông báo nội bộ (ưu tiên ghim) | Tất cả |
| `POST` | `/api/announcements` | Đăng thông báo mới & phát notification/webhook | Admin, HR |
| `GET` | `/api/announcements/[id]` | Xem chi tiết thông báo | Tất cả |
| `PATCH` | `/api/announcements/[id]` | Chỉnh sửa thông báo | Admin, HR |
| `DELETE` | `/api/announcements/[id]` | Xóa thông báo | Admin, HR |
| `GET` | `/api/kudos` | Lấy danh sách tường Kudos công khai | Tất cả |
| `POST` | `/api/kudos` | Gửi điểm thưởng Kudos cho đồng nghiệp | Tất cả |
| `GET` | `/api/kudos/summary` | Thống kê cộng đồng & Top Kudos tháng | Tất cả |

---

## 3. Kiểm thử Tự động

Chạy kiểm thử tại `tests/community.test.ts`:
```bash
pnpm vitest run tests/community.test.ts
```
