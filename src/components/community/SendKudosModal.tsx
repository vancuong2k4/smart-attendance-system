'use client'

import React, { useState, useEffect } from 'react'
import { X, HeartHandshake, Send, AlertCircle } from 'lucide-react'
import { KudosCategory } from '@prisma/client'
import { KUDOS_CATEGORY_MAP } from '@/lib/community'

interface EmployeeOption {
  id: string
  fullName: string
  employeeCode: string
  position?: string
  branch?: { name: string }
}

interface SendKudosModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function SendKudosModal({
  isOpen,
  onClose,
  onSuccess,
}: SendKudosModalProps) {
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [receiverId, setReceiverId] = useState('')
  const [category, setCategory] = useState<KudosCategory>(KudosCategory.TEAMWORK)
  const [points, setPoints] = useState<number>(10)
  const [message, setMessage] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null)
      setMessage('')
      setReceiverId('')
      setCategory(KudosCategory.TEAMWORK)
      setPoints(10)
      setIsPublic(true)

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
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!receiverId) {
      setErrorMessage('Vui lòng chọn đồng nghiệp để gửi lời khen Kudos')
      return
    }
    if (message.trim().length < 5) {
      setErrorMessage('Vui lòng nhập lời nhắn ghi nhận (tối thiểu 5 ký tự)')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/kudos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId,
          category,
          points,
          message: message.trim(),
          isPublic,
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Không thể gửi Kudos')
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      setErrorMessage(err.message || 'Có lỗi xảy ra khi gửi Kudos')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Gửi Kudos Ghi Nhận Đồng Nghiệp
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lan tỏa văn hóa cảm ơn và ghi nhận đóng góp tích cực trong công ty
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Đồng nghiệp nhận Kudos <span className="text-rose-500">*</span>
            </label>
            <select
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="">-- Chọn đồng nghiệp --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                  {emp.position ? ` - ${emp.position}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Danh hiệu ghi nhận
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(KUDOS_CATEGORY_MAP).map(([key, meta]) => {
                const isSelected = category === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setCategory(key as KudosCategory)
                      setPoints(meta.defaultPoints)
                    }}
                    className={`p-2.5 rounded-xl text-left border transition-all text-xs flex items-center gap-2 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/40 ring-1 ring-emerald-500'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-lg">{meta.emoji}</span>
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {meta.label}
                      </div>
                      <div className="text-[10px] text-slate-400">+{meta.defaultPoints} điểm</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Số điểm thưởng (5 - 50 điểm)
            </label>
            <div className="flex items-center gap-2">
              {[10, 15, 20, 30, 50].map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setPoints(pt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    points === pt
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  +{pt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Lời nhắn cảm ơn <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Cảm ơn bạn đã hỗ trợ team hoàn thành release đúng tiến độ..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isPublicKudos"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700"
            />
            <label htmlFor="isPublicKudos" className="text-xs text-slate-700 dark:text-slate-300">
              Hiển thị công khai trên Bảng vinh danh Kudos toàn công ty
            </label>
          </div>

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
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Đang gửi...' : 'Gửi Kudos ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
export default SendKudosModal
