import { Slot } from '@radix-ui/react-slot'
import { cn } from '../../lib/utils.js'

const variants = {
  default: 'bg-primary-solid text-white hover:bg-primary-hover shadow-sm',
  outline: 'border border-line bg-surface text-ink hover:bg-surface-muted',
  secondary: 'bg-primary-soft text-primary hover:bg-[#dfe8f8]',
  ghost: 'text-muted hover:bg-surface-muted hover:text-ink',
  destructive: 'bg-dena text-white hover:bg-[#991b1b]',
}

export function Button({ asChild = false, variant = 'default', size = 'default', className, ...props }) {
  const Component = asChild ? Slot : 'button'
  return <Component className={cn('inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50', variants[variant] || variants.default, size === 'sm' && 'min-h-8 px-3 text-xs', size === 'icon' && 'size-10 p-0', className)} {...props} />
}
