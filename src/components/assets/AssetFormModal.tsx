'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  Package,
  Sparkles,
  Save,
  AlertCircle,
} from 'lucide-react'
import { AssetCategory, AssetStatus } from '@prisma/client'
import { ASSET_CATEGORY_MAP, ASSET_STATUS_MAP, generateAssetCode } from '@/lib/assets'

export interface AssetFormData {
  id?: string
  assetCode: string
  name: string
  category: AssetCategory
  status: AssetStatus
  brand?: string | null
  model?: string | null
  serialNumber?: string | null
  purchaseDate?: string | null
  purchasePrice: number
  warrantyUntil?: string | null
  branchId?: string | null
  notes?: string | null
}

interface BranchOption {
  id: string
  name: string
  code: string
}

interface AssetFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  initialData?: Partial<AssetFormData> | null
  branches?: BranchOption[]
}

export function AssetFormModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  branches = [],
}: AssetFormModalProps) {
  const isEditing = !!initialData?.id

  const [formData, setFormData] = useState<AssetFormData>({
    assetCode: generateAssetCode(AssetCategory.LAPTOP),
    name: '',
    category: AssetCategory.LAPTOP,
    status: AssetStatus.AVAILABLE,
    brand: '',
    model: '',
    serialNumber: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    purchasePrice: 0,
    warrantyUntil: '',
    branchId: '',
    notes: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null)
      if (initialData) {
        setFormData({
          id: initialData.id,
          assetCode: initialData.assetCode || generateAssetCode(initialData.category || AssetCategory.LAPTOP),
          name: initialData.name || '',
          category: initialData.category || AssetCategory.LAPTOP,
          status: initialData.status || AssetStatus.AVAILABLE,
          brand: initialData.brand || '',
          model: initialData.model || '',
          serialNumber: initialData.serialNumber || '',
          purchaseDate: initialData.purchaseDate ? initialData.purchaseDate.substring(0, 10) : '',
          purchasePrice: initialData.purchasePrice ?? 0,
          warrantyUntil: initialData.warrantyUntil ? initialData.warrantyUntil.substring(0, 10) : '',
          branchId: initialData.branchId || '',
          notes: initialData.notes || '',
        })
      } else {
        setFormData({
          assetCode: generateAssetCode(AssetCategory.LAPTOP),
          name: '',
          category: AssetCategory.LAPTOP,
          status: AssetStatus.AVAILABLE,
          brand: '',
          model: '',
          serialNumber: '',
          purchaseDate: new Date().toISOString().split('T')[0],
          purchasePrice: 0,
          warrantyUntil: '',
          branchId: '',
          notes: '',
        })
      }
    }
  }, [isOpen, initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!formData.name.trim()) {
      setErrorMessage('Vui lòng nhập tên tài sản / thiết bị')
      return
    }
    if (!formData.assetCode.trim()) {
      setErrorMessage('Vui lòng nhập mã tài sản')
      return
    }

    setSubmitting(true)
    try {
      const payload: any = {
        ...formData,
        assetCode: formData.assetCode.trim().toUpperCase(),
        purchasePrice: Number(formData.purchasePrice) || 0,
        purchaseDate: formData.purchaseDate ? formData.purchaseDate : null,
        warrantyUntil: formData.warrantyUntil ? formData.warrantyUntil : null,
        branchId: formData.branchId ? formData.branchId : null,
      }

      const url = isEditing && formData.id ? `/api/assets/${formData.id}` : '/api/assets'
      const method = isEditing && formData.id ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Lỗi khi lưu thông tin tài sản')
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      setErrorMessage(err.message || 'Có lỗi xảy ra, vui lòng thử lại')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {isEditing ? 'Cập nhật Thông tin Tài sản' : 'Thêm Mới Tài sản / Thiết bị'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Khai báo mã tài sản, thông số kỹ thuật, giá trị và thời hạn bảo hành
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Row 1: Danh mục & Mã tài sản */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Danh mục tài sản <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => {
                  const cat = e.target.value as AssetCategory
                  setFormData((prev) => ({
                    ...prev,
                    category: cat,
                    assetCode: isEditing ? prev.assetCode : generateAssetCode(cat),
                  }))
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {Object.entries(ASSET_CATEGORY_MAP).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mã tài sản <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      assetCode: generateAssetCode(prev.category),
                    }))
                  }
                  className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> Tự sinh mã
                </button>
              </div>
              <input
                type="text"
                value={formData.assetCode}
                onChange={(e) =>
                  setFormData({ ...formData, assetCode: e.target.value.toUpperCase() })
                }
                placeholder="LAP-2026-1024"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Row 2: Tên tài sản & Trạng thái */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tên tài sản / Thiết bị <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="MacBook Pro 14 M3 / Thẻ từ văn phòng"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Trạng thái hiện tại
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as AssetStatus })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {Object.entries(ASSET_STATUS_MAP).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Hãng, Model, Serial */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Thương hiệu / Hãng
              </label>
              <input
                type="text"
                value={formData.brand || ''}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="Apple, Dell, Logitech..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Model / Phiên bản
              </label>
              <input
                type="text"
                value={formData.model || ''}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="A2918 / XPS 13"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Số Serial (S/N)
              </label>
              <input
                type="text"
                value={formData.serialNumber || ''}
                onChange={(e) =>
                  setFormData({ ...formData, serialNumber: e.target.value })
                }
                placeholder="C02X..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Row 4: Giá mua, Ngày mua, Hạn bảo hành */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Giá trị mua (VNĐ)
              </label>
              <input
                type="number"
                min="0"
                step="100000"
                value={formData.purchasePrice}
                onChange={(e) =>
                  setFormData({ ...formData, purchasePrice: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Ngày mua
              </label>
              <input
                type="date"
                value={formData.purchaseDate || ''}
                onChange={(e) =>
                  setFormData({ ...formData, purchaseDate: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Bảo hành đến ngày
              </label>
              <input
                type="date"
                value={formData.warrantyUntil || ''}
                onChange={(e) =>
                  setFormData({ ...formData, warrantyUntil: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Row 5: Chi nhánh */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Thuộc kho chi nhánh
            </label>
            <select
              value={formData.branchId || ''}
              onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="">-- Kho Tổng (Toàn công ty) --</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Ghi chú tình trạng / Cấu hình
            </label>
            <textarea
              rows={2}
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="RAM 16GB, SSD 512GB, kèm sạc zin..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {submitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Thêm tài sản'}
          </button>
        </div>
      </div>
    </div>
  )
}
export default AssetFormModal
