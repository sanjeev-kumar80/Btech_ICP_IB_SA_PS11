import { formatIndianPaise } from '../../lib/utils.js'

export function BalanceChip({ direction = 'lena', paise = 0 }) {
  const lena = direction === 'lena'
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${lena ? 'bg-[#e9f5eb] text-lena' : 'bg-[#fcebea] text-dena'}`}><span>{lena ? 'Lena' : 'Dena'}</span>{formatIndianPaise(paise)}</span>
}
