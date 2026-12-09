'use client'

import React from 'react'
import {
  X,
  FileText,
  User,
  Building2,
  Printer,
  Wallet,
  ShieldMinus,
  Banknote,
  Clock,
} from 'lucide-react'
import PayrollStatusBadge from './PayrollStatusBadge'

interface PayslipDetailModalProps {
  isOpen: boolean
  onClose: () => void
  payslip: any | null
}

export function PayslipDetailModal({
  isOpen,
  onClose,
  payslip,
}: PayslipDetailModalProps) {
  if (!isOpen || !payslip) return null

  const totalInsurance =
    (payslip.socialInsurance || 0) +
    (payslip.healthInsurance || 0) +
    (payslip.unemploymentIns || 0)
  const totalDeductions =
    totalInsurance + (payslip.personalIncomeTax || 0) + (payslip.otherDeductions || 0)

  const fmt = (val: number) => `${Math.round(val || 0).toLocaleString('vi-VN')} ₫`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  Phiếu Lương Điện Tử
                </h2>
                {payslip.payrollRun?.status && (
                  <PayrollStatusBadge status={payslip.payrollRun.status} />
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {payslip.payrollRun?.title || `Kỳ lương ${payslip.payrollRun?.month}/${payslip.payrollRun?.year}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Employee Info */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-sm">
                <User className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {payslip.employee?.fullName}
                  <span className="ml-2 font-mono text-xs font-normal text-slate-500">
                    ({payslip.employee?.employeeCode})
                  </span>
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                  <span>{payslip.employee?.position || 'Nhân viên'}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {payslip.employee?.branch?.name || 'Toàn công ty'}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right text-xs">
              <div className="text-slate-400">Lương hợp đồng (Gross)</div>
              <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                {fmt(payslip.baseSalary)}
              </div>
            </div>
          </div>

          {/* Attendance & OT Summary */}
          <div className="grid grid-cols-4 gap-3 text-center text-xs">
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-slate-400 text-[11px]">Công chuẩn</div>
              <div className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                {payslip.standardWorkDays} ngày
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-slate-400 text-[11px]">Công thực tế</div>
              <div className="font-bold text-indigo-600 dark:text-indigo-400 text-sm mt-0.5">
                {payslip.actualWorkDays} ngày
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-slate-400 text-[11px]">Phép có lương</div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">
                {payslip.paidLeaveDays} ngày
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-slate-400 text-[11px] flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> Giờ OT
              </div>
              <div className="font-bold text-amber-600 dark:text-amber-400 text-sm mt-0.5">
                {payslip.otHours} giờ
              </div>
            </div>
          </div>

          {/* Income vs Deductions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Thu nhập */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                <Wallet className="w-4 h-4" /> I. Các khoản Thu nhập
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương theo ngày công:</span>
                  <span className="font-mono font-semibold">{fmt(payslip.proratedSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương làm thêm giờ (OT):</span>
                  <span className="font-mono font-semibold">{fmt(payslip.otPay)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp (Ăn trưa, đi lại):</span>
                  <span className="font-mono font-semibold">{fmt(payslip.allowances)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Thưởng hiệu suất / Kudos:</span>
                  <span className="font-mono font-semibold">{fmt(payslip.bonuses)}</span>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between font-bold text-slate-800 dark:text-slate-100">
                  <span>Tổng thu nhập (Gross):</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400">
                    {fmt(payslip.grossIncome)}
                  </span>
                </div>
              </div>
            </div>

            {/* Khấu trừ */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldMinus className="w-4 h-4" /> II. Các khoản Khấu trừ
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">BHXH (8%):</span>
                  <span className="font-mono font-semibold">{fmt(payslip.socialInsurance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">BHYT (1.5%):</span>
                  <span className="font-mono font-semibold">{fmt(payslip.healthInsurance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">BHTN (1%):</span>
                  <span className="font-mono font-semibold">{fmt(payslip.unemploymentIns)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Thuế TNCN lũy tiến:</span>
                  <span className="font-mono font-semibold">{fmt(payslip.personalIncomeTax)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Khấu trừ khác:</span>
                  <span className="font-mono font-semibold">{fmt(payslip.otherDeductions)}</span>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between font-bold text-slate-800 dark:text-slate-100">
                  <span>Tổng khấu trừ:</span>
                  <span className="font-mono text-rose-600 dark:text-rose-400">
                    -{fmt(totalDeductions)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Net Salary Banner */}
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                <Banknote className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                  Thực lĩnh (Net Salary)
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  Số tiền chuyển khoản thực tế sau khi trừ bảo hiểm & thuế TNCN
                </div>
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
              {fmt(payslip.netSalary)}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            In phiếu lương
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
export default PayslipDetailModal
