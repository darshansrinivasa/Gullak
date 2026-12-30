/**
 * Lightweight CSV parsing for broker holdings files (no external deps).
 */

function parseCsvLine(line) {
  const fields = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    const next = line[i + 1]

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      fields.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  fields.push(current.trim())
  return fields
}

export function normalizeCsvHeader(header) {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[%]/g, ' percent')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function parseCsvText(text) {
  const normalized = text.replace(/^\uFEFF/, '').trim()
  if (!normalized) {
    throw new Error('The file is empty.')
  }

  const lines = normalized.split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) {
    throw new Error(
      'The file must include a header row and at least one holding.',
    )
  }

  const headers = parseCsvLine(lines[0]).map(normalizeCsvHeader)
  const rows = []

  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i])
    if (values.every((value) => !value)) continue

    const row = {}
    headers.forEach((header, index) => {
      row[header] = values[index] ?? ''
    })
    rows.push(row)
  }

  if (rows.length === 0) {
    throw new Error('No holdings were found in the file.')
  }

  return { headers, rows }
}

export function parseNumericValue(raw) {
  if (raw == null || raw === '') return null
  const cleaned = String(raw)
    .replace(/[₹,\s]/g, '')
    .replace(/[()]/g, '')
    .trim()
  const value = Number(cleaned)
  return Number.isFinite(value) ? value : null
}

export function pickField(row, aliases) {
  for (const alias of aliases) {
    const value = row[alias]
    if (value != null && String(value).trim() !== '') {
      return String(value).trim()
    }
  }
  return ''
}
