import { Slot } from '@radix-ui/react-slot'
import { cn } from '../../lib/utils.js'

const variants = {
  default: 'bg-primary text-white hover:bg-[#172f73] shadow-sm',
  outline: 'border border-line bg-white text-ink hover:bg-[#f8f6ef]',
  ghost: 'text-muted hover:bg-[#f4f2ec] hover:text-ink',
  destructive: 'bg-dena text-white hover:bg-[#991b1b]',
}

export function Button({ asChild = false, variant = 'default', size = 'default', className, ...props }) {
  const Component = asChild ? Slot : 'button'
  return <Component className={cn('inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50', variants[variant] || variants.default, size === 'sm' && 'min-h-8 px-3 text-xs', size === 'icon' && 'size-10 p-0', className)} {...props} />
}
