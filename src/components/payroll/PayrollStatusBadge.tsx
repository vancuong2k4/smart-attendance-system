'use client'

import React from 'react'
import { PayrollStatus } from '@prisma/client'
import { PAYROLL_STATUS_MAP } from '@/lib/payroll-engine'
import { FileEdit, Clock, Lock, CheckCircle2 } from 'lucide-react'

export function PayrollStatusBadge({
  status,
  className = '',
}: {
  status: PayrollStatus
  className?: string
}) {
  const meta = PAYROLL_STATUS_MAP[status] || {
    label: status,
    color: 'text-slate-600 bg-slate-100 border-slate-200',
  }

  const getIcon = () => {
    switch (status) {
      case PayrollStatus.DRAFT:
        return <FileEdit className="w-3.5 h-3.5 mr-1" />
      case PayrollStatus.REVIEWING:
        return <Clock className="w-3.5 h-3.5 mr-1" />
      case PayrollStatus.APPROVED:
        return <Lock className="w-3.5 h-3.5 mr-1" />
      case PayrollStatus.PAID:
        return <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
      default:
        return null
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
export default PayrollStatusBadge
