import { cn } from '../../lib/utils.js'

function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex min-h-[180px] flex-col items-center justify-center px-5 py-8 text-center', className)}>
      {Icon && <span className="mb-3 grid size-11 place-items-center rounded-lg bg-[#edf1fa] text-primary"><Icon size={19} aria-hidden="true" /></span>}
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs leading-5 text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export { EmptyState }
