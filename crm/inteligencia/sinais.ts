// O radar compartilha contagens, nunca peças ou dados de anunciantes.
const labels = new Set(['rapidez', 'qualidade', 'experiência', 'personalização', 'suporte', 'garantia'])
type Reading = { name: string; total: number; angles: Array<{ value: string; total: number }> }
export interface Report { generatedAt: string; segments: Reading[] }
const validCount = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0

export function variantsFor<T extends { angle: string }>(creative: { variants: T[] }, reading?: Reading) {
  const counts = new Map(reading?.angles.map(row => [row.value, row.total]))
  return [...creative.variants].sort((a, b) => (counts.get(b.angle) ?? 0) - (counts.get(a.angle) ?? 0))
}

export function readSignals(value: unknown, site: string, market: string, segments: string[]): Report | null {
  if (!value || typeof value !== 'object') return null
  const file = value as Record<string, unknown>
  if (file.site !== site || file.market !== market || typeof file.generatedAt !== 'string' ||
      !Number.isFinite(Date.parse(file.generatedAt)) || !Array.isArray(file.segments) ||
      file.segments.length > segments.length) return null
  const rows: Reading[] = []
  for (const row of file.segments) {
    if (!row || !segments.includes(row.name) || rows.some(r => r.name === row.name) ||
        !validCount(row.total) || !Array.isArray(row.angles) || row.angles.length > labels.size) return null
    const angles: Reading['angles'] = []
    for (const hit of row.angles) {
      if (!hit || !labels.has(hit.value) || !validCount(hit.total) || hit.total > row.total ||
          angles.some(a => a.value === hit.value)) return null
      angles.push({ value: hit.value, total: hit.total })
    }
    rows.push({ name: row.name, total: row.total, angles })
  }
  return { generatedAt: new Date(file.generatedAt).toISOString(), segments: rows }
}
