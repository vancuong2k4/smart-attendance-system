'use client'

import React from 'react'
import { Pin, Calendar, Building2, User, Edit, Trash2, Megaphone } from 'lucide-react'
import { AnnouncementCategoryBadge } from './CommunityBadges'

interface AnnouncementFeedProps {
  announcements: any[]
  loading?: boolean
  canManage?: boolean
  onEdit?: (item: any) => void
  onDelete?: (item: any) => void
}

export function AnnouncementFeed({
  announcements,
  loading = false,
  canManage = false,
  onEdit,
  onDelete,
}: AnnouncementFeedProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 animate-pulse space-y-3"
          >
            <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-1/3" />
            <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
            <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-2/3" />
          </div>
        ))}
      </div>
    )
  }

  if (announcements.length === 0) {
    return (
      <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-400">
        <Megaphone className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Chưa có thông báo nội bộ nào
        </p>
        <p className="text-xs mt-1">Các bản tin và chính sách mới từ công ty sẽ hiển thị tại đây.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {announcements.map((item) => (
        <div
          key={item.id}
          className={`p-5 rounded-2xl border transition-all shadow-sm ${
            item.isPinned
              ? 'bg-amber-50/40 dark:bg-amber-950/10 border-amber-300 dark:border-amber-800/70'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {item.isPinned && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    <Pin className="w-3 h-3 mr-1" />
                    Đã ghim
                  </span>
                )}
                <AnnouncementCategoryBadge category={item.category} />
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  {item.branch?.name || 'Toàn công ty'}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {item.title}
              </h3>
            </div>

            {canManage && (
              <div className="flex items-center gap-1 shrink-0">
                {onEdit && (
                  <button
                    onClick={() => onEdit(item)}
                    title="Chỉnh sửa"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => onDelete(item)}
                    title="Xóa thông báo"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="mt-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {item.content}
          </p>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>
                Đăng bởi <strong className="text-slate-600 dark:text-slate-300">{item.author?.fullName}</strong>
                {item.author?.position ? ` (${item.author.position})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{new Date(item.createdAt).toLocaleString('vi-VN')}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
export default AnnouncementFeed
