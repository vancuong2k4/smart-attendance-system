'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Wallet,
  Plus,
  Play,
  CheckCircle2,
  Send,
  Eye,
  Trash2,
  FileText,
  Lock,
} from 'lucide-react'
import { PayrollStatus } from '@prisma/client'
import PayrollMetricsCards from '@/components/payroll/PayrollMetricsCards'
import PayrollStatusBadge from '@/components/payroll/PayrollStatusBadge'
import PayrollRunModal from '@/components/payroll/PayrollRunModal'
import PayslipDetailModal from '@/components/payroll/PayslipDetailModal'

interface BranchOption {
  id: string
  name: string
}

export default function PayrollPage() {
  const [activeTab, setActiveTab] = useState<'runs' | 'my-payslips'>('runs')

  const [runs, setRuns] = useState<any[]>([])
  const [loadingRuns, setLoadingRuns] = useState(true)
  const [selectedRunDetail, setSelectedRunDetail] = useState<any | null>(null)

  const [myPayslips, setMyPayslips] = useState<any[]>([])
  const [loadingPayslips, setLoadingPayslips] = useState(true)

  const [branches, setBranches] = useState<BranchOption[]>([])
  const [runModalOpen, setRunModalOpen] = useState(false)
  const [selectedPayslip, setSelectedPayslip] = useState<any | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  const [processingId, setProcessingId] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 5000)
  }

  useEffect(() => {
    fetch('/api/branches')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) setBranches(json.data)
      })
      .catch(() => {})
  }, [])

  const loadRuns = useCallback(() => {
    setLoadingRuns(true)
    fetch('/api/payroll/runs')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.items) {
          setRuns(json.data.items)
          if (json.data.items.length > 0 && !selectedRunDetail) {
            loadRunDetail(json.data.items[0].id)
          }
        } else {
          setActiveTab('my-payslips')
        }
      })
      .catch(() => setActiveTab('my-payslips'))
      .finally(() => setLoadingRuns(false))
  }, [])

  const loadRunDetail = (runId: string) => {
    fetch(`/api/payroll/runs/${runId}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setSelectedRunDetail(json.data)
        }
      })
      .catch(() => {})
  }

  const loadMyPayslips = useCallback(() => {
    setLoadingPayslips(true)
    fetch('/api/payroll/payslips')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.items) {
          setMyPayslips(json.data.items)
        }
      })
      .finally(() => setLoadingPayslips(false))
  }, [])

  useEffect(() => {
    loadRuns()
    loadMyPayslips()
  }, [loadRuns, loadMyPayslips])

  const handleGenerate = async (runId: string) => {
    setProcessingId(runId)
    try {
      const res = await fetch(`/api/payroll/runs/${runId}/generate`, { method: 'POST' })
      const json = await res.json()
      if (json.success) {
        showToast(json.data?.message || 'Đã tính lương tự động thành công!')
        loadRuns()
        loadRunDetail(runId)
      } else {
        alert(json.message || 'Không thể chạy tính lương')
      }
    } finally {
      setProcessingId(null)
    }
  }

  const handleApproveOrPay = async (runId: string, action: 'APPROVE' | 'PAY') => {
    const confirmMsg =
      action === 'PAY'
        ? 'Xác nhận chi trả và phát hành phiếu lương điện tử tới toàn thể nhân viên?'
        : 'Xác nhận phê duyệt & khóa sổ bảng lương này?'
    if (!confirm(confirmMsg)) return

    setProcessingId(runId)
    try {
      const res = await fetch(`/api/payroll/runs/${runId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      const json = await res.json()
      if (json.success) {
        showToast(json.data?.message || 'Thao tác thành công!')
        loadRuns()
        loadRunDetail(runId)
        loadMyPayslips()
      } else {
        alert(json.message || 'Thao tác thất bại')
      }
    } finally {
      setProcessingId(null)
    }
  }

  const handleDeleteRun = async (runId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa kỳ lương này?')) return
    const res = await fetch(`/api/payroll/runs/${runId}`, { method: 'DELETE' })
    const json = await res.json()
    if (json.success) {
      showToast('Đã xóa kỳ lương')
      if (selectedRunDetail?.id === runId) setSelectedRunDetail(null)
      loadRuns()
    } else {
      alert(json.message || 'Không thể xóa')
    }
  }

  const activeMetrics = selectedRunDetail || runs[0] || {
    totalEmployees: 0,
    totalGross: 0,
    totalNet: 0,
    totalDeductions: 0,
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Bảng Lương Tự Động & Phiếu Lương Điện Tử
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tính lương Gross/Net, BHXH 10.5%, Thuế TNCN lũy tiến 7 bậc và phát hành phiếu lương
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRunModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Tạo Kỳ Tính Lương
        </button>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <button
          onClick={() => setActiveTab('runs')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'runs'
              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Quản lý Kỳ Lương ({runs.length})
        </button>
        <button
          onClick={() => setActiveTab('my-payslips')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'my-payslips'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Phiếu lương của tôi ({myPayslips.length})
        </button>
      </div>

      {activeTab === 'runs' ? (
        <div className="space-y-6">
          <PayrollMetricsCards
            totalEmployees={activeMetrics.totalEmployees}
            totalGross={activeMetrics.totalGross}
            totalNet={activeMetrics.totalNet}
            totalDeductions={activeMetrics.totalDeductions}
            loading={loadingRuns}
          />

          {/* Payroll Runs Table */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 font-bold text-xs uppercase tracking-wider text-slate-500">
              Danh sách các Kỳ Tính Lương
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Mã kỳ</th>
                    <th className="py-3 px-4">Tên kỳ lương</th>
                    <th className="py-3 px-4">Tháng / Năm</th>
                    <th className="py-3 px-4">Nhân sự</th>
                    <th className="py-3 px-4">Tổng Thực Lĩnh (Net)</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {runs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Chưa có kỳ lương nào. Nhấn &ldquo;Tạo Kỳ Tính Lương&rdquo; để bắt đầu.
                      </td>
                    </tr>
                  ) : (
                    runs.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => loadRunDetail(r.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedRunDetail?.id === r.id
                            ? 'bg-indigo-50/50 dark:bg-indigo-950/20'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-750/50'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {r.code}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-100">
                          {r.title}
                        </td>
                        <td className="py-3 px-4">
                          {r.month}/{r.year}
                        </td>
                        <td className="py-3 px-4">{r.totalEmployees} NV</td>
                        <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {Math.round(r.totalNet || 0).toLocaleString('vi-VN')} ₫
                        </td>
                        <td className="py-3 px-4">
                          <PayrollStatusBadge status={r.status} />
                        </td>
                        <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {(r.status === PayrollStatus.DRAFT ||
                              r.status === PayrollStatus.REVIEWING) && (
                              <button
                                onClick={() => handleGenerate(r.id)}
                                disabled={processingId === r.id}
                                title="Chạy tính lương tự động"
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold flex items-center gap-1"
                              >
                                <Play className="w-3 h-3" /> Tính lương
                              </button>
                            )}

                            {r.status === PayrollStatus.REVIEWING && (
                              <button
                                onClick={() => handleApproveOrPay(r.id, 'APPROVE')}
                                disabled={processingId === r.id}
                                title="Duyệt & Khóa sổ"
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold flex items-center gap-1"
                              >
                                <Lock className="w-3 h-3" /> Duyệt
                              </button>
                            )}

                            {(r.status === PayrollStatus.REVIEWING ||
                              r.status === PayrollStatus.APPROVED) && (
                              <button
                                onClick={() => handleApproveOrPay(r.id, 'PAY')}
                                disabled={processingId === r.id}
                                title="Chi trả & Phát hành phiếu lương"
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-semibold flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" /> Phát hành
                              </button>
                            )}

                            {r.status !== PayrollStatus.PAID && (
                              <button
                                onClick={() => handleDeleteRun(r.id)}
                                title="Xóa"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Run Payslips */}
          {selectedRunDetail && selectedRunDetail.payslips?.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  Chi tiết Phiếu lương — {selectedRunDetail.title}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold">
                      <th className="py-3 px-4">Nhân viên</th>
                      <th className="py-3 px-4">Công thực tế</th>
                      <th className="py-3 px-4">OT (Giờ)</th>
                      <th className="py-3 px-4">Thu nhập (Gross)</th>
                      <th className="py-3 px-4">Bảo hiểm + Thuế</th>
                      <th className="py-3 px-4">Thực lĩnh (Net)</th>
                      <th className="py-3 px-4 text-right">Phiếu lương</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {selectedRunDetail.payslips.map((p: any) => {
                      const totalDed =
                        (p.socialInsurance || 0) +
                        (p.healthInsurance || 0) +
                        (p.unemploymentIns || 0) +
                        (p.personalIncomeTax || 0) +
                        (p.otherDeductions || 0)

                      return (
                        <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-750/50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800 dark:text-slate-100">
                              {p.employee?.fullName}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {p.employee?.employeeCode}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {p.actualWorkDays} / {p.standardWorkDays}
                          </td>
                          <td className="py-3 px-4">{p.otHours}h</td>
                          <td className="py-3 px-4 font-mono">
                            {Math.round(p.grossIncome).toLocaleString('vi-VN')} ₫
                          </td>
                          <td className="py-3 px-4 font-mono text-rose-600 dark:text-rose-400">
                            -{Math.round(totalDed).toLocaleString('vi-VN')} ₫
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {Math.round(p.netSalary).toLocaleString('vi-VN')} ₫
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedPayslip({
                                  ...p,
                                  payrollRun: selectedRunDetail,
                                })
                                setDetailModalOpen(true)
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-indigo-50 text-indigo-600 dark:text-indigo-300 font-semibold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Xem phiếu
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* My Payslips Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loadingPayslips ? (
            <div className="col-span-3 py-12 text-center text-xs text-slate-400">
              Đang tải phiếu lương...
            </div>
          ) : myPayslips.length === 0 ? (
            <div className="col-span-3 p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-400">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Chưa có phiếu lương nào được phát hành
              </p>
            </div>
          ) : (
            myPayslips.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  setSelectedPayslip(p)
                  setDetailModalOpen(true)
                }}
                className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:border-indigo-400 transition-all cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {p.payrollRun?.code}
                  </span>
                  {p.payrollRun?.status && <PayrollStatusBadge status={p.payrollRun.status} />}
                </div>
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  {p.payrollRun?.title}
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Thực lĩnh (Net):</span>
                  <span className="text-lg font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                    {Math.round(p.netSalary).toLocaleString('vi-VN')} ₫
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modals */}
      <PayrollRunModal
        isOpen={runModalOpen}
        onClose={() => setRunModalOpen(false)}
        onSuccess={(created) => {
          showToast('Đã khởi tạo kỳ lương mới!')
          loadRuns()
          if (created?.id) loadRunDetail(created.id)
        }}
        branches={branches}
      />

      <PayslipDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        payslip={selectedPayslip}
      />
    </div>
  )
}
