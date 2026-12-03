import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils.js'

const buttonStyles = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white shadow-sm hover:bg-primary/90',
        outline: 'border border-line bg-white text-ink hover:bg-paper',
        secondary: 'bg-[#eaf0fb] text-primary hover:bg-[#dfe8f8]',
        ghost: 'text-muted hover:bg-[#f1eee6] hover:text-ink',
        destructive: 'bg-dena text-white hover:bg-dena/90',
      },
      size: {
        default: 'h-10',
        sm: 'h-8 min-h-8 rounded px-3 text-xs',
        icon: 'size-10 p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({ className, variant, size, asChild = false, ...props }) {
  const Component = asChild ? Slot : 'button'
  return <Component className={cn(buttonStyles({ variant, size }), className)} {...props} />
}

export { Button }