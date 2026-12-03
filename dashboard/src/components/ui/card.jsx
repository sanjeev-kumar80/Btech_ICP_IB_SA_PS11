import { cn } from '../../lib/utils.js'

export function Card({ className, ...props }) { return <section className={cn('rounded-xl border border-line bg-white shadow-sm', className)} {...props} /> }
export function CardHeader({ className, ...props }) { return <div className={cn('grid gap-1 border-b border-line p-5', className)} {...props} /> }
export function CardTitle({ className, ...props }) { return <h2 className={cn('text-base font-bold text-ink', className)} {...props} /> }
export function CardContent({ className, ...props }) { return <div className={cn('p-5', className)} {...props} /> }
