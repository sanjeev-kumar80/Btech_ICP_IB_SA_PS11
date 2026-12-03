import { cn } from '../../lib/utils.js'

function Card({ className, ...props }) {
  return <section className={cn('min-w-0 max-w-full overflow-hidden rounded-lg border border-line bg-white shadow-sm', className)} {...props} />
}

function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5 p-5', className)} {...props} />
}

function CardTitle({ className, ...props }) {
  return <h2 className={cn('text-base font-bold text-ink', className)} {...props} />
}

function CardDescription({ className, ...props }) {
  return <p className={cn('text-sm leading-6 text-muted', className)} {...props} />
}

function CardContent({ className, ...props }) {
  return <div className={cn('px-5 pb-5', className)} {...props} />
}

function CardFooter({ className, ...props }) {
  return <div className={cn('flex items-center px-5 pb-5', className)} {...props} />
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle }