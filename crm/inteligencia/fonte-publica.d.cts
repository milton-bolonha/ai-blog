export function query(
  term: string,
  settings: {
    enabled: boolean
    manualEnabled: boolean
    market: string
    language: string
    sources?: Record<string, boolean>
  },
  get: (url: URL) => Promise<string>,
  now: Date
): Promise<{ matches: unknown[]; other: unknown[] }>
