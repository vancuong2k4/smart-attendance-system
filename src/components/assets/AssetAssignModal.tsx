'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  UserPlus,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { AssetStatus } from '@prisma/client'

interface EmployeeOption {
  id: string
  fullName: string
  employeeCode: string
  branch?: { name: string }
}

interface AssetAssignModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  asset: any | null
  mode: 'ASSIGN' | 'RETURN'
}

export function AssetAssignModal({
  isOpen,
  onClose,
  onSuccess,
  asset,
  mode,
}: AssetAssignModalProps) {
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [employeeId, setEmployeeId] = useState('')
  const [condition, setCondition] = useState(
    mode === 'ASSIGN' ? 'Mới / Hoạt động bình thường' : 'Đã kiểm tra, nguyên vẹn'
  )
  const [nextStatus, setNextStatus] = useState<AssetStatus>(AssetStatus.AVAILABLE)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null)
      setNotes('')
      setCondition(
        mode === 'ASSIGN' ? 'Mới / Hoạt động bình thường' : 'Đã kiểm tra, nguyên vẹn'
      )
      setNextStatus(AssetStatus.AVAILABLE)

      if (mode === 'ASSIGN') {
        fetch('/api/employees?limit=200')
          .then((res) => res.json())
          .then((json) => {
            if (json.success && Array.isArray(json.data?.employees)) {
              setEmployees(json.data.employees)
            } else if (Array.isArray(json.data)) {
              setEmployees(json.data)
            }
          })
          .catch((err) => console.error('Failed to load employees:', err))
      }
    }
  }, [isOpen, mode])

  if (!isOpen || !asset) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (mode === 'ASSIGN' && !employeeId) {
      setErrorMessage('Vui lòng chọn nhân viên nhận bàn giao')
      return
    }

    setSubmitting(true)
    try {
      const url =
        mode === 'ASSIGN'
          ? `/api/assets/${asset.id}/assign`
          : `/api/assets/${asset.id}/return`

      const payload =
        mode === 'ASSIGN'
          ? { employeeId, conditionOut: condition, notes }
          : { conditionIn: condition, nextStatus, notes }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Thao tác thất bại')
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      setErrorMessage(err.message || 'Có lỗi xảy ra, vui lòng thử lại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-md flex flex-col border border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                mode === 'ASSIGN'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600'
              }`}
            >
              {mode === 'ASSIGN' ? (
                <UserPlus className="w-5 h-5" />
              ) : (
                <RotateCcw className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                {mode === 'ASSIGN' ? 'Bàn Giao Tài Sản' : 'Thu Hồi Tài Sản'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {asset.name} ({asset.assetCode})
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {mode === 'ASSIGN' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nhân viên nhận tài sản <span className="text-rose-500">*</span>
              </label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="">-- Chọn nhân viên --</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.employeeCode})
                    {emp.branch?.name ? ` - ${emp.branch.name}` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-slate-500">Đang giao cho: </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {asset.currentAssignment?.employee?.fullName || 'Nhân viên'} (
                  {asset.currentAssignment?.employee?.employeeCode})
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Trạng thái kho sau thu hồi
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as AssetStatus)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value={AssetStatus.AVAILABLE}>Sẵn sàng cấp phát lại (AVAILABLE)</option>
                  <option value={AssetStatus.MAINTENANCE}>Cần bảo trì / sửa chữa (MAINTENANCE)</option>
                  <option value={AssetStatus.LOST}>Bị mất / Thất lạc (LOST)</option>
                  <option value={AssetStatus.RETIRED}>Thanh lý / Hỏng (RETIRED)</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {mode === 'ASSIGN' ? 'Tình trạng khi bàn giao' : 'Tình trạng khi thu hồi'}
            </label>
            <input
              type="text"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Ghi chú biên bản
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ghi chú thêm về phụ kiện đi kèm..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-5 py-2 text-xs font-semibold text-white rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50 ${
                mode === 'ASSIGN'
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting
                ? 'Đang xử lý...'
                : mode === 'ASSIGN'
                  ? 'Xác nhận bàn giao'
                  : 'Xác nhận thu hồi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
export default AssetAssignModal
