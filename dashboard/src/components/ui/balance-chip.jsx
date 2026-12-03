import { cn, formatIndianPaise } from '../../lib/utils.js'

function BalanceChip({ direction = 'lena', paise = 0, className }) {
  const lena = direction === 'lena'
  return (
    <span className={cn('inline-flex min-h-7 items-center rounded-full border px-2.5 py-1 text-xs font-bold', lena ? 'border-[#c7e4ce] bg-[#edf7ef] text-lena' : 'border-[#f0caca] bg-[#fdf0ef] text-dena', className)}>
      {lena ? 'Lena' : 'Dena'} · {formatIndianPaise(paise)}
    </span>
  )
}

export { BalanceChip }
