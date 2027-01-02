export interface Story {
  slug: string
  category: string
  pages: { image: string; alt: string; title: string; text: string }[]
}

export function loadStory(slug: string, signal: AbortSignal): Promise<Story>
