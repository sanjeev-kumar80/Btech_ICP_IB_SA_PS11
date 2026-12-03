import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './button.jsx'

export function ErrorState({ title = 'Could not load this data', message = 'Check that the backend is running, then try again.', onRetry }) {
  return <div className="grid justify-items-center gap-2 px-5 py-10 text-center"><AlertCircle className="text-dena" size={22} aria-hidden="true" /><h3 className="text-sm font-bold text-ink">{title}</h3><p className="max-w-sm text-xs leading-5 text-muted">{message}</p>{onRetry && <Button className="mt-2" size="sm" variant="outline" onClick={onRetry}><RefreshCw size={14} /> Try again</Button>}</div>
}
