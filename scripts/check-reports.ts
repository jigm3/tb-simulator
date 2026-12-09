/**
 * Checks the NYC borough data in src/model/nycData.ts against the local copies of the
 * NYC Health reports in docs/nyc-reports/ (needs `pdftotext` from poppler-utils).
 *
 * Usage: npm run check:reports
 *
 * For each row, every borough count and rate must appear as a number in the text of the
 * cited page or the two pages either side (printed page numbers and PDF page indexes can
 * differ by a page or two). Citywide cases and rates are checked against R2025 Table 10.
 */
import { execFileSync } from 'node:child_process'
import { BOROUGH_ROWS, CITYWIDE, REPORT_URLS } from '../src/model/nycData.ts'

const DIR = 'docs/nyc-reports'
const file = (key: string) => `${DIR}/${REPORT_URLS[key].split('/').pop()}`

/**
 * The 2009–2011 summary is laid out as two-page spreads: printed page p is on PDF page
 * ceil((p + 1) / 2), so printed p.17 (Figure 7) is PDF page 9.
 */
const PDF_PAGE: Record<string, (printed: number) => number> = {
  R0911: (p) => Math.ceil((p + 1) / 2),
}

function pageText(key: string, printed: number, spread = 2): string {
  const page = PDF_PAGE[key]?.(printed) ?? printed
  const f = Math.max(1, page - spread)
  return execFileSync('pdftotext', ['-layout', '-f', String(f), '-l', String(page + spread), file(key), '-'], { encoding: 'utf8' })
}

/** Numbers as written in the text, so "7.3" does not match "17.35" and "14" does not match "140". */
function numbers(text: string): Set<string> {
  return new Set(text.replace(/,(?=\d{3}\b)/g, '').match(/\d+(?:\.\d+)?/g) ?? [])
}

const fmtRate = (r: number) => r.toFixed(1)
let checked = 0
const problems: string[] = []

for (const row of BOROUGH_ROWS) {
  // Each citation part is "<KEY> ... p.<page>"; a row can cite one page for rates and another for counts
  const parts = row.source.split(';').map((p) => p.trim())
  const found = new Set<string>()
  for (const part of parts) {
    const key = part.split(' ')[0]
    const page = Number(part.match(/p\.(\d+)/)?.[1])
    if (!REPORT_URLS[key] || !page) {
      problems.push(`${row.year}: cannot parse citation "${part}"`)
      continue
    }
    for (const n of numbers(pageText(key, page))) found.add(n)
  }
  for (const c of row.cases) {
    checked++
    if (!found.has(String(c))) problems.push(`${row.year}: count ${c} not on the cited page(s) (${row.source})`)
  }
  for (const r of row.rates ?? []) {
    checked++
    if (!found.has(fmtRate(r))) problems.push(`${row.year}: rate ${fmtRate(r)} not on the cited page(s) (${row.source})`)
  }
}

// Citywide: R2025 Table 10, p.38
const city = numbers(pageText('R2025', 38))
for (const c of CITYWIDE) {
  checked += 2
  if (!city.has(String(c.cases))) problems.push(`citywide ${c.year}: count ${c.cases} not in R2025 Table 10`)
  if (!city.has(fmtRate(c.rate))) problems.push(`citywide ${c.year}: rate ${fmtRate(c.rate)} not in R2025 Table 10`)
}

console.log(`${checked} values checked against ${DIR}/; ${problems.length} not found`)
for (const p of problems) console.log(`  ${p}`)
if (problems.length) process.exitCode = 1
