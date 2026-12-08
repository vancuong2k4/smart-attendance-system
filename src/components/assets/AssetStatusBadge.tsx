'use client'

import React from 'react'
import { AssetCategory, AssetStatus } from '@prisma/client'
import { ASSET_CATEGORY_MAP, ASSET_STATUS_MAP } from '@/lib/assets'
import {
  Laptop,
  Smartphone,
  CreditCard,
  Shirt,
  Monitor,
  Box,
  CheckCircle2,
  UserCheck,
  Wrench,
  AlertTriangle,
  Archive,
} from 'lucide-react'

export function AssetStatusBadge({
  status,
  className = '',
}: {
  status: AssetStatus
  className?: string
}) {
  const meta = ASSET_STATUS_MAP[status] || {
    label: status,
    color: 'text-slate-600 bg-slate-100 border-slate-200',
  }

  const getIcon = () => {
    switch (status) {
      case AssetStatus.AVAILABLE:
        return <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
      case AssetStatus.ASSIGNED:
        return <UserCheck className="w-3.5 h-3.5 mr-1" />
      case AssetStatus.MAINTENANCE:
        return <Wrench className="w-3.5 h-3.5 mr-1" />
      case AssetStatus.LOST:
        return <AlertTriangle className="w-3.5 h-3.5 mr-1" />
      case AssetStatus.RETIRED:
      default:
        return <Archive className="w-3.5 h-3.5 mr-1" />
    }
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.color} ${className}`}
    >
      {getIcon()}
      {meta.label}
    </span>
  )
}

export function AssetCategoryBadge({
  category,
  className = '',
}: {
  category: AssetCategory
  className?: string
}) {
  const meta = ASSET_CATEGORY_MAP[category] || {
    label: category,
    color: 'text-slate-700 bg-slate-50 border-slate-200',
  }

  const getIcon = () => {
    switch (category) {
      case AssetCategory.LAPTOP:
        return <Laptop className="w-3.5 h-3.5 mr-1 opacity-80" />
      case AssetCategory.PHONE:
        return <Smartphone className="w-3.5 h-3.5 mr-1 opacity-80" />
      case AssetCategory.ACCESS_CARD:
        return <CreditCard className="w-3.5 h-3.5 mr-1 opacity-80" />
      case AssetCategory.UNIFORM:
        return <Shirt className="w-3.5 h-3.5 mr-1 opacity-80" />
      case AssetCategory.PERIPHERAL:
        return <Monitor className="w-3.5 h-3.5 mr-1 opacity-80" />
      default:
        return <Box className="w-3.5 h-3.5 mr-1 opacity-80" />
    }
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${meta.color} ${className}`}
    >
      {getIcon()}
      {meta.label}
    </span>
  )
}
