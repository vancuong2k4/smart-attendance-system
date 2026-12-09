'use client'

import React, { useState, useEffect } from 'react'
import { X, Megaphone, Save, AlertCircle, Pin } from 'lucide-react'
import { AnnouncementCategory } from '@prisma/client'
import { ANNOUNCEMENT_CATEGORY_MAP } from '@/lib/community'

export interface AnnouncementFormData {
  id?: string
  title: string
  content: string
  category: AnnouncementCategory
  isPinned: boolean
  branchId?: string | null
  expiresAt?: string | null
}

interface BranchOption {
  id: string
  name: string
}

interface AnnouncementFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  initialData?: Partial<AnnouncementFormData> | null
  branches?: BranchOption[]
}

export function AnnouncementFormModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  branches = [],
}: AnnouncementFormModalProps) {
  const isEditing = !!initialData?.id

  const [formData, setFormData] = useState<AnnouncementFormData>({
    title: '',
    content: '',
    category: AnnouncementCategory.GENERAL,
    isPinned: false,
    branchId: '',
    expiresAt: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null)
      if (initialData) {
        setFormData({
          id: initialData.id,
          title: initialData.title || '',
          content: initialData.content || '',
          category: initialData.category || AnnouncementCategory.GENERAL,
          isPinned: initialData.isPinned ?? false,
          branchId: initialData.branchId || '',
          expiresAt: initialData.expiresAt ? initialData.expiresAt.substring(0, 10) : '',
        })
      } else {
        setFormData({
          title: '',
          content: '',
          category: AnnouncementCategory.GENERAL,
          isPinned: false,
          branchId: '',
          expiresAt: '',
        })
      }
    }
  }, [isOpen, initialData])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!formData.title.trim() || !formData.content.trim()) {
      setErrorMessage('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo')
      return
    }

    setSubmitting(true)
    try {
      const payload: any = {
        ...formData,
        branchId: formData.branchId || null,
        expiresAt: formData.expiresAt || null,
      }

      const url = isEditing && formData.id ? `/api/announcements/${formData.id}` : '/api/announcements'
      const method = isEditing && formData.id ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Lỗi khi đăng thông báo')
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {isEditing ? 'Chỉnh sửa Thông báo Nội bộ' : 'Đăng Thông báo Mới'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Truyền thông tin tức, chính sách hoặc sự kiện tới toàn thể nhân viên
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
              Tiêu đề thông báo <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Ví dụ: Thông báo lịch nghỉ mát Teambuilding Hè 2026..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Phân loại bản tin
              </label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value as AnnouncementCategory })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {Object.entries(ANNOUNCEMENT_CATEGORY_MAP).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Phạm vi áp dụng
              </label>
              <select
                value={formData.branchId || ''}
                onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="">-- Toàn công ty --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nội dung chi tiết <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={5}
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="Nhập nội dung thông báo gửi tới toàn thể nhân viên..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center pt-1">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="pinAnnouncementCheckbox"
                checked={formData.isPinned}
                onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
              />
              <label
                htmlFor="pinAnnouncementCheckbox"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1"
              >
                <Pin className="w-3.5 h-3.5 text-rose-500" />
                Ghim thông báo lên đầu bảng tin
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tự ẩn sau ngày (tùy chọn)
              </label>
              <input
                type="date"
                value={formData.expiresAt || ''}
                onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </form>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {submitting ? 'Đang đăng...' : isEditing ? 'Lưu thay đổi' : 'Đăng thông báo'}
          </button>
        </div>
      </div>
    </div>
  )
}
export default AnnouncementFormModal
