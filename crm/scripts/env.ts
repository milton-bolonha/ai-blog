import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Read only the private package's file, never the public site's environment file.
const file = fileURLToPath(new URL('../.env.cmyk.local', import.meta.url))
const inheritedUri = process.env.MONGODB_URI !== undefined
if (existsSync(file)) process.loadEnvFile(file)
export const mongoUriSource = inheritedUri
  ? 'ambiente do processo (tem prioridade sobre crm/.env.cmyk.local)'
  : process.env.MONGODB_URI !== undefined ? 'crm/.env.cmyk.local' : 'não definida'
