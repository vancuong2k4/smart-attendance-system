# Bảng Lương Tự Động & Phiếu Lương Điện Tử (Automated Payroll Engine & Electronic Payslips)

Tài liệu kỹ thuật cho module Tính lương tự động chuẩn Việt Nam (BHXH 10.5%, Thuế TNCN lũy tiến 7 bậc, Lương OT, Giảm trừ gia cảnh) và Phát hành Phiếu lương Điện tử trong Hệ thống Điểm danh Thông minh (Smart Attendance System).

---

## 1. Tổng quan tính năng

1. **Công thức Tính lương Chuẩn Việt Nam (`src/lib/payroll-engine.ts`)**:
   - **Lương ngày công thực tế (`proratedSalary`)**: Dựa trên lương hợp đồng Gross, ngày công chuẩn (trừ ngày lễ có lương) và tổng ngày công thực tế + nghỉ phép có lương.
   - **Lương làm thêm giờ (`otPay`)**: Tính theo giờ công tiêu chuẩn (8h/ngày) nhân hệ số OT (mặc định 150%).
   - **Khấu trừ Bảo hiểm Bắt buộc (10.5%)**: BHXH 8%, BHYT 1.5%, BHTN 1% (có áp dụng trần đóng BHXH 20 lần lương cơ sở).
   - **Thuế TNCN Lũy tiến 7 bậc**: Áp dụng giảm trừ bản thân 11.000.000 VNĐ + người phụ thuộc (4.400.000 VNĐ/người) và biểu thuế lũy tiến từng phần (5% $\rightarrow$ 35%).

2. **Quy trình Phê duyệt & Phát hành (`PayrollRun` & `Payslip`)**:
   - `DRAFT` $\rightarrow$ `REVIEWING` (sau khi chạy tính lương tự động) $\rightarrow$ `APPROVED` (khóa sổ) $\rightarrow$ `PAID` (chi trả & gửi phiếu lương điện tử).
   - Khi chuyển sang `PAID`, hệ thống tự động gửi In-App Notification đến từng nhân viên và kích hoạt Webhook `PAYROLL_PUBLISHED`.

---

## 2. Danh mục API Endpoints

| Phương thức | Endpoint | Mô tả | Quyền hạn |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payroll/runs` | Lấy danh sách các kỳ lương | Admin, HR |
| `POST` | `/api/payroll/runs` | Khởi tạo kỳ lương mới | Admin, HR |
| `GET` | `/api/payroll/runs/[id]` | Chi tiết kỳ lương & danh sách phiếu lương | Admin, HR |
| `PATCH` | `/api/payroll/runs/[id]` | Cập nhật thông tin kỳ lương | Super Admin, HR |
| `DELETE` | `/api/payroll/runs/[id]` | Xóa kỳ lương (chưa thanh toán) | Super Admin |
| `POST` | `/api/payroll/runs/[id]/generate` | Chạy tính lương tự động từ công, hợp đồng, OT, phép | Admin, HR |
| `POST` | `/api/payroll/runs/[id]/approve` | Duyệt khóa sổ hoặc chi trả & phát hành phiếu lương | Super Admin, HR |
| `GET` | `/api/payroll/payslips` | Xem danh sách phiếu lương điện tử cá nhân | Tất cả (Scoped) |

---

## 3. Kiểm thử Tự động

Chạy bộ test tại `tests/payroll-engine.test.ts`:
```bash
pnpm vitest run tests/payroll-engine.test.ts
```
