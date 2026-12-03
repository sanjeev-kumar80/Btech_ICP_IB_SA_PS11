import { cn } from '../../lib/utils.js'

const variants = {
  muted: 'bg-[#f2f1ec] text-muted',
  success: 'bg-[#e9f5eb] text-lena',
  warning: 'bg-[#fff5dc] text-pending',
  danger: 'bg-[#fcebea] text-dena',
  primary: 'bg-[#e9edf7] text-primary',
  lena: 'bg-[#e9f5eb] text-lena',
  dena: 'bg-[#fcebea] text-dena',
  pending: 'bg-[#fff5dc] text-pending',
  default: 'bg-[#e9edf7] text-primary',
  outline: 'border border-line bg-surface text-ink',
}

export function Badge({ variant = 'muted', className, ...props }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold', variants[variant] || variants.muted, className)} {...props} />
}
