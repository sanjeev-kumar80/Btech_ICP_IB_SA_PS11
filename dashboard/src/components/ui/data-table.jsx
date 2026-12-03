export function DataTable({ columns, data, emptyState }) {
  if (!data?.length) return emptyState || <p className="p-6 text-center text-sm text-muted">No records found.</p>
  return <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b border-line bg-[#faf9f5] text-[11px] uppercase tracking-wide text-muted">{columns.map((column) => <th className="px-5 py-3 font-bold" key={column.key}>{column.header}</th>)}</tr></thead><tbody>{data.map((row, index) => <tr className="border-b border-line last:border-0 hover:bg-[#fffdf8]" key={row._id || index}>{columns.map((column) => <td className="px-5 py-3.5 text-ink" key={column.key}>{column.cell ? column.cell(row) : row[column.key]}</td>)}</tr>)}</tbody></table></div>
}
