import type { Story } from './load-story.js'

export type Format = { id: 'feed' | 'square' | 'story' | 'summary'; label: string; height: number }
export declare const formats: readonly Format[]
export declare function prepareCards(options: {
  story: Story
  format: Format
  brand: string
  host: string
  mark: string
  signal: AbortSignal
  onCard: (file: File) => void
}): Promise<void>
