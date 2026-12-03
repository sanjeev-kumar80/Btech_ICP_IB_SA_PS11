import { Inbox } from 'lucide-react'

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return <div className="grid justify-items-center gap-2 px-5 py-10 text-center"><span className="grid size-10 place-items-center rounded-full bg-[#f4f2ec] text-muted"><Icon size={18} aria-hidden="true" /></span><h3 className="text-sm font-bold text-ink">{title}</h3>{description && <p className="max-w-sm text-xs leading-5 text-muted">{description}</p>}{action && <div className="mt-2">{action}</div>}</div>
}
