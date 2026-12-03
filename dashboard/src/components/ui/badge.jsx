import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils.js'

const badgeStyles = cva('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold', {
  variants: {
    variant: {
      default: 'border-[#cbd6ef] bg-[#edf1fa] text-primary',
      lena: 'border-[#c7e4ce] bg-[#edf7ef] text-lena',
      dena: 'border-[#f0caca] bg-[#fdf0ef] text-dena',
      pending: 'border-[#f0d7a2] bg-[#fff7e6] text-pending',
      muted: 'border-line bg-[#f6f4ef] text-muted',
      outline: 'border-line bg-white text-ink',
    },
  },
  defaultVariants: { variant: 'default' },
})

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeStyles({ variant }), className)} {...props} />
}

export { Badge }