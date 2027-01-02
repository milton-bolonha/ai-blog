import type { Document, IndexDescription } from 'mongodb'

export type CollectionSpec = {
  name: string
  required: string[]
  properties: Record<string, Document>
  indexes?: IndexDescription[]
  expression?: Document
}
