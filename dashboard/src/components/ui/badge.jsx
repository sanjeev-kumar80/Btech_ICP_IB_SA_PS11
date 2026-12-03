import { cn } from '../../lib/utils.js'

const variants = { muted: 'bg-[#f2f1ec] text-muted', success: 'bg-[#e9f5eb] text-lena', warning: 'bg-[#fff5dc] text-pending', danger: 'bg-[#fcebea] text-dena', primary: 'bg-[#e9edf7] text-primary' }
export function Badge({ variant = 'muted', className, ...props }) { return <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold', variants[variant] || variants.muted, className)} {...props} /> }
