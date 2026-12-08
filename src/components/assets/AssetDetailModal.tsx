'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  Package,
  Calendar,
  DollarSign,
  ShieldCheck,
  Building2,
  History,
  User,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { AssetStatusBadge, AssetCategoryBadge } from './AssetStatusBadge'

interface AssetDetailModalProps {
  isOpen: boolean
  onClose: () => void
  assetId?: string | null
}

export function AssetDetailModal({
  isOpen,
  onClose,
  assetId,
}: AssetDetailModalProps) {
  const [loading, setLoading] = useState(false)
  const [asset, setAsset] = useState<any | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && assetId) {
      setLoading(true)
      setError(null)
      fetch(`/api/assets/${assetId}`)
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data) {
            setAsset(json.data)
          } else {
            setError(json.message || 'Không thể tải chi tiết tài sản')
          }
        })
        .catch(() => setError('Lỗi kết nối khi tải chi tiết tài sản'))
        .finally(() => setLoading(false))
    }
  }, [isOpen, assetId])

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
                {asset ? asset.name : 'Chi tiết Tài sản & Lịch sử Bàn giao'}
              </h2>
              {asset && (
                <p className="text-xs font-mono text-slate-500">
                  Mã tài sản: {asset.assetCode}
                </p>
              )}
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
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="py-12 text-center text-xs text-slate-500">
              Đang tải dữ liệu tài sản...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {!loading && !error && asset && (
            <>
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <AssetCategoryBadge category={asset.category} />
                <AssetStatusBadge status={asset.status} />
                {asset.branch && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    <Building2 className="w-3.5 h-3.5 mr-1" />
                    {asset.branch.name}
                  </span>
                )}
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Thông số kỹ thuật
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hãng / Model:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {asset.brand || '—'} {asset.model || ''}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Số Serial (S/N):</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {asset.serialNumber || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5" /> Giá trị & Bảo hành
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Giá mua:</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {Number(asset.purchasePrice || 0).toLocaleString('vi-VN')} ₫
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hạn bảo hành:</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {asset.warrantyUntil
                          ? new Date(asset.warrantyUntil).toLocaleDateString('vi-VN')
                          : 'Không có'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Assignment History */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <History className="w-4 h-4" /> Lịch sử Cấp phát & Thu hồi ({asset.assignments?.length || 0})
                </h3>

                {!asset.assignments || asset.assignments.length === 0 ? (
                  <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400">
                    Tài sản này chưa từng được bàn giao cho nhân viên nào.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {asset.assignments.map((a: any) => (
                      <div
                        key={a.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-indigo-500" />
                            {a.employee?.fullName} ({a.employee?.employeeCode})
                          </div>
                          {a.returnedAt ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Đã thu hồi
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Đang giữ
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Giao: {new Date(a.assignedAt).toLocaleDateString('vi-VN')}
                          </span>
                          {a.returnedAt && (
                            <>
                              <ArrowRight className="w-3 h-3" />
                              <span>
                                Thu hồi: {new Date(a.returnedAt).toLocaleDateString('vi-VN')}
                              </span>
                            </>
                          )}
                        </div>

                        {a.conditionOut && (
                          <div className="text-[11px] text-slate-600 dark:text-slate-400">
                            Tình trạng giao: <span className="font-medium">{a.conditionOut}</span>
                            {a.conditionIn ? ` • Thu hồi: ${a.conditionIn}` : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border border-slate-300 dark:border-slate-700"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
export default AssetDetailModal
