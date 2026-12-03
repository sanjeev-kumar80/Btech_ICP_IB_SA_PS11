import { cn } from '../../lib/utils.js'

function DataTable({ columns, data = [], emptyState, className }) {
  if (!data.length) return <div className={cn('min-h-[180px]', className)}>{emptyState}</div>

  return (
    <div className={cn('w-full max-w-full overflow-x-auto', className)}>
      <table className="min-w-[640px] w-full border-collapse text-left text-sm">
        <thead className="border-y border-line bg-[#faf9f5] text-[11px] font-bold uppercase tracking-wide text-muted">
          <tr>{columns.map((column) => <th className="whitespace-nowrap px-5 py-3" key={column.key}>{column.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.map((row, rowIndex) => (
            <tr className="bg-white transition-colors hover:bg-[#fffdf8]" key={row._id || row.id || rowIndex}>
              {columns.map((column) => <td className="px-5 py-3.5 text-sm text-ink" key={column.key}>{column.cell ? column.cell(row) : row[column.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export { DataTable }
