import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils.js'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export function DialogContent({ className, children, ...props }) {
  return <DialogPrimitive.Portal><DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/35" /><DialogPrimitive.Content className={cn('fixed left-1/2 top-1/2 z-50 grid max-h-[90vh] w-[calc(100%-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto rounded-xl border border-line bg-paper p-6 shadow-xl', className)} {...props}>{children}<DialogPrimitive.Close className="absolute right-4 top-4 grid size-8 place-items-center rounded-md text-muted hover:bg-white" aria-label="Close"><X size={17} /></DialogPrimitive.Close></DialogPrimitive.Content></DialogPrimitive.Portal>
}
export function DialogHeader({ className, ...props }) { return <div className={cn('grid gap-1 pr-8', className)} {...props} /> }
export function DialogTitle({ className, ...props }) { return <DialogPrimitive.Title className={cn('text-lg font-extrabold text-ink', className)} {...props} /> }
export function DialogDescription({ className, ...props }) { return <DialogPrimitive.Description className={cn('text-sm leading-6 text-muted', className)} {...props} /> }
