'use client'

import React from 'react'
import { AnnouncementCategory, KudosCategory } from '@prisma/client'
import { ANNOUNCEMENT_CATEGORY_MAP, KUDOS_CATEGORY_MAP } from '@/lib/community'
import { Megaphone, ShieldAlert, Calendar, BookOpen } from 'lucide-react'

export function AnnouncementCategoryBadge({
  category,
  className = '',
}: {
  category: AnnouncementCategory
  className?: string
}) {
  const meta = ANNOUNCEMENT_CATEGORY_MAP[category] || {
    label: category,
    color: 'text-slate-700 bg-slate-50 border-slate-200',
  }

  const getIcon = () => {
    switch (category) {
      case AnnouncementCategory.URGENT:
        return <ShieldAlert className="w-3.5 h-3.5 mr-1" />
      case AnnouncementCategory.POLICY:
        return <BookOpen className="w-3.5 h-3.5 mr-1" />
      case AnnouncementCategory.EVENT:
        return <Calendar className="w-3.5 h-3.5 mr-1" />
      default:
        return <Megaphone className="w-3.5 h-3.5 mr-1" />
    }
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.color} ${className}`}
    >
      {getIcon()}
      {meta.label}
    </span>
  )
}

export function KudosCategoryBadge({
  category,
  points,
  className = '',
}: {
  category: KudosCategory
  points?: number
  className?: string
}) {
  const meta = KUDOS_CATEGORY_MAP[category] || {
    label: category,
    emoji: '🌟',
    color: 'text-slate-700 bg-slate-50 border-slate-200',
  }

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.color}`}
      >
        <span className="mr-1">{meta.emoji}</span>
        {meta.label}
      </span>
      {typeof points === 'number' && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          +{points} điểm
        </span>
      )}
    </div>
  )
}
