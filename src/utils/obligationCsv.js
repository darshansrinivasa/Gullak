import { obligationTypeLabel } from './obligations'
import { stripRichTextToPlainText } from './richText'
import { downloadCsv } from './investmentCsv'

function escapeCsv(value) {
  const s = String(value ?? '')
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

/**
 * Build a CSV string from obligation rows (typically the filtered list).
 */
export function buildObligationsCsv(obligations = []) {
  const headers = ['Name', 'Amount', 'Due date', 'Type', 'Status', 'Notes']
  const lines = [headers.map(escapeCsv).join(',')]

  for (const o of obligations) {
    lines.push(
      [
        o.name ?? '',
        o.amount ?? '',
        o.dueDate ?? '',
        obligationTypeLabel(o.frequency),
        o.isActive ? 'Active' : 'Inactive',
        stripRichTextToPlainText(o.notes ?? ''),
      ]
        .map(escapeCsv)
        .join(','),
    )
  }

  return lines.join('\n')
}

export function exportObligationsCsv(
  obligations,
  filename = 'obligations.csv',
) {
  downloadCsv(filename, buildObligationsCsv(obligations))
}
