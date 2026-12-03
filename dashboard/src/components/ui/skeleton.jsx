import { cn } from '../../lib/utils.js'

function Skeleton({ className, ...props }) {
  return <div className={cn('animate-pulse rounded-md bg-[#e9e6dc]', className)} {...props} />
}

export { Skeleton }
