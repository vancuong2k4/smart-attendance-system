'use client'

import React from 'react'
import { TripStatus } from '@prisma/client'
import { TRIP_STATUS_MAP } from '@/lib/business-trips'
import { Clock, CheckCircle2, Plane, Award, XCircle, Ban } from 'lucide-react'

export function TripStatusBadge({
  status,
  className = '',
}: {
  status: TripStatus
  className?: string
}) {
  const meta = TRIP_STATUS_MAP[status] || {
    label: status,
    color: 'text-slate-600 bg-slate-100 border-slate-200',
  }

  const getIcon = () => {
    switch (status) {
      case TripStatus.PENDING:
        return <Clock className="w-3.5 h-3.5 mr-1" />
      case TripStatus.APPROVED:
        return <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
      case TripStatus.IN_PROGRESS:
        return <Plane className="w-3.5 h-3.5 mr-1" />
      case TripStatus.COMPLETED:
        return <Award className="w-3.5 h-3.5 mr-1" />
      case TripStatus.REJECTED:
        return <XCircle className="w-3.5 h-3.5 mr-1" />
      case TripStatus.CANCELLED:
      default:
        return <Ban className="w-3.5 h-3.5 mr-1" />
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
export default TripStatusBadge
