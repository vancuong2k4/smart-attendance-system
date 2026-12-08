'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Package,
  Plus,
  Search,
  Eye,
  Edit,
  UserPlus,
  RotateCcw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react'
import { AssetCategory, AssetStatus } from '@prisma/client'
import AssetMetricsCards, { AssetMetricsData } from '@/components/assets/AssetMetricsCards'
import { AssetCategoryBadge, AssetStatusBadge } from '@/components/assets/AssetStatusBadge'
import AssetFormModal, { AssetFormData } from '@/components/assets/AssetFormModal'
import AssetAssignModal from '@/components/assets/AssetAssignModal'
import AssetDetailModal from '@/components/assets/AssetDetailModal'
import { ASSET_CATEGORY_MAP, ASSET_STATUS_MAP } from '@/lib/assets'

interface BranchOption {
  id: string
  name: string
  code: string
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  })

  const [metrics, setMetrics] = useState<AssetMetricsData | null>(null)
  const [loadingMetrics, setLoadingMetrics] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [branchId, setBranchId] = useState<string>('')
  const [branches, setBranches] = useState<BranchOption[]>([])

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [formInitialData, setFormInitialData] = useState<Partial<AssetFormData> | null>(null)

  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [assignMode, setAssignMode] = useState<'ASSIGN' | 'RETURN'>('ASSIGN')
  const [selectedAsset, setSelectedAsset] = useState<any | null>(null)

  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [detailAssetId, setDetailAssetId] = useState<string | null>(null)

  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 5000)
  }

  useEffect(() => {
    fetch('/api/branches')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setBranches(json.data)
        }
      })
      .catch((err) => console.error('Failed to load branches:', err))
  }, [])

  const loadMetrics = useCallback(() => {
    setLoadingMetrics(true)
    const params = new URLSearchParams()
    if (branchId) params.set('branchId', branchId)

    fetch(`/api/assets/metrics?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setMetrics(json.data)
        }
      })
      .catch((err) => console.error('Failed to load asset metrics:', err))
      .finally(() => setLoadingMetrics(false))
  }, [branchId])

  const loadAssets = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('page', pagination.page.toString())
    params.set('limit', pagination.limit.toString())
    if (search.trim()) params.set('search', search.trim())
    if (category) params.set('category', category)
    if (status) params.set('status', status)
    if (branchId) params.set('branchId', branchId)

    fetch(`/api/assets?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setAssets(json.data.items || [])
          setPagination((prev) => ({
            ...prev,
            total: json.data.pagination?.total ?? 0,
            totalPages: json.data.pagination?.totalPages ?? 1,
          }))
        }
      })
      .catch((err) => console.error('Failed to load assets:', err))
      .finally(() => setLoading(false))
  }, [pagination.page, pagination.limit, search, category, status, branchId])

  useEffect(() => {
    loadMetrics()
  }, [loadMetrics])

  useEffect(() => {
    loadAssets()
  }, [loadAssets])

  const handleCreate = () => {
    setFormInitialData(null)
    setFormModalOpen(true)
  }

  const handleEdit = (asset: any) => {
    setFormInitialData(asset)
    setFormModalOpen(true)
  }

  const handleAssign = (asset: any) => {
    setSelectedAsset(asset)
    setAssignMode('ASSIGN')
    setAssignModalOpen(true)
  }

  const handleReturn = (asset: any) => {
    setSelectedAsset(asset)
    setAssignMode('RETURN')
    setAssignModalOpen(true)
  }

  const handleViewDetail = (assetId: string) => {
    setDetailAssetId(assetId)
    setDetailModalOpen(true)
  }

  const handleDelete = async (asset: any) => {
    if (!confirm(`Bạn có chắc muốn xóa tài sản "${asset.name}" (${asset.assetCode})?`)) {
      return
    }
    try {
      const res = await fetch(`/api/assets/${asset.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (json.success) {
        showToast(`Đã xóa tài sản ${asset.assetCode}`)
        loadMetrics()
        loadAssets()
      } else {
        alert(json.message || 'Không thể xóa tài sản')
      }
    } catch {
      alert('Lỗi kết nối khi xóa tài sản')
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Quản lý Tài sản & Cấp phát Thiết bị
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Theo dõi laptop, thẻ từ, đồng phục cấp phát cho nhân sự và thu hồi khi nghỉ việc
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreate}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Thêm Tài sản Mới
        </button>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Metrics Cards */}
      <AssetMetricsCards
        metrics={metrics}
        loading={loadingMetrics}
        activeStatusFilter={status}
        onFilterStatus={(st) => {
          setStatus(st || '')
          setPagination((prev) => ({ ...prev, page: 1 }))
        }}
      />

      {/* Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPagination((prev) => ({ ...prev, page: 1 }))
              }}
              placeholder="Tìm theo mã tài sản, tên, hãng, serial..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPagination((prev) => ({ ...prev, page: 1 }))
            }}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            <option value="">-- Tất cả danh mục --</option>
            {Object.entries(ASSET_CATEGORY_MAP).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPagination((prev) => ({ ...prev, page: 1 }))
            }}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            <option value="">-- Tất cả trạng thái --</option>
            {Object.entries(ASSET_STATUS_MAP).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            value={branchId}
            onChange={(e) => {
              setBranchId(e.target.value)
              setPagination((prev) => ({ ...prev, page: 1 }))
            }}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          >
            <option value="">-- Tất cả chi nhánh --</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-4">Mã Tài sản</th>
                <th className="py-3.5 px-4">Tên thiết bị & Serial</th>
                <th className="py-3.5 px-4">Danh mục</th>
                <th className="py-3.5 px-4">Giá trị</th>
                <th className="py-3.5 px-4">Người đang giữ</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-40 mb-1" />
                      <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-24" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-24" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-20" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-28" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-full w-24" />
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                      Không tìm thấy tài sản nào
                    </p>
                  </td>
                </tr>
              ) : (
                assets.map((a) => (
                  <tr
                    key={a.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-750/50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      <button
                        onClick={() => handleViewDetail(a.id)}
                        className="hover:underline text-left"
                      >
                        {a.assetCode}
                      </button>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {a.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {a.brand ? `${a.brand} ` : ''}
                        {a.serialNumber ? `• S/N: ${a.serialNumber}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <AssetCategoryBadge category={a.category} />
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700 dark:text-slate-300">
                      {a.purchasePrice ? `${a.purchasePrice.toLocaleString('vi-VN')} ₫` : '—'}
                    </td>

                    <td className="py-3.5 px-4">
                      {a.currentAssignment?.employee ? (
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {a.currentAssignment.employee.fullName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {a.currentAssignment.employee.employeeCode}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Lưu kho</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <AssetStatusBadge status={a.status} />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleViewDetail(a.id)}
                          title="Xem chi tiết & Lịch sử"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {a.status === AssetStatus.AVAILABLE && (
                          <button
                            onClick={() => handleAssign(a)}
                            title="Bàn giao cho nhân viên"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                          >
                            <UserPlus className="w-4 h-4" />
                          </button>
                        )}

                        {a.status === AssetStatus.ASSIGNED && (
                          <button
                            onClick={() => handleReturn(a)}
                            title="Thu hồi tài sản"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/60"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => handleEdit(a)}
                          title="Chỉnh sửa"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/60"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDelete(a)}
                          title="Xóa"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
          <div>
            Hiển thị <span className="font-semibold">{assets.length}</span> /{' '}
            <span className="font-semibold">{pagination.total}</span> tài sản
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
              }
              disabled={pagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium">
              Trang {pagination.page} / {pagination.totalPages || 1}
            </span>
            <button
              onClick={() =>
                setPagination((prev) => ({
                  ...prev,
                  page: Math.min(pagination.totalPages, prev.page + 1),
                }))
              }
              disabled={pagination.page >= pagination.totalPages}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AssetFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSuccess={() => {
          showToast('Đã lưu thông tin tài sản thành công')
          loadMetrics()
          loadAssets()
        }}
        initialData={formInitialData}
        branches={branches}
      />

      <AssetAssignModal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        onSuccess={() => {
          showToast(
            assignMode === 'ASSIGN'
              ? 'Đã bàn giao tài sản cho nhân viên'
              : 'Đã thu hồi tài sản về kho'
          )
          loadMetrics()
          loadAssets()
        }}
        asset={selectedAsset}
        mode={assignMode}
      />

      <AssetDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        assetId={detailAssetId}
      />
    </div>
  )
}
