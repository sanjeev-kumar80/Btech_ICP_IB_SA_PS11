import { AlertTriangle } from 'lucide-react'
import { Button } from './button.jsx'

function ErrorState({ title = 'Something went wrong', message = 'Please try again.', onRetry }) {
  return (
    <div className="flex min-h-[210px] flex-col items-center justify-center px-5 py-8 text-center">
      <span className="mb-3 grid size-11 place-items-center rounded-lg bg-[#fdf0ef] text-dena"><AlertTriangle size={19} aria-hidden="true" /></span>
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-muted">{message}</p>
      {onRetry && <Button className="mt-4" size="sm" variant="outline" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export { ErrorState }
