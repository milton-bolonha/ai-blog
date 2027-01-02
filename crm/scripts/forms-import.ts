import { open, readFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { connection, fromMongo, type Database } from '../server/db.js'
import { IntakeUnavailable, saveLocalSubmissions, type Submission } from '../server/intake.js'

class ImportError extends Error {}

const expected = ['name', 'whatsapp', 'email', 'assunto', 'message', 'referrer', 'created_at']
const allowed = new Set([...expected, 'ip', 'user_agent', 'form-name', 'bot-field'])
const maxBytes = 8 * 1024 * 1024

// O export pode conter mensagens entre aspas, com vírgulas, aspas duplas e parágrafos.
function* records(text: string) {
  let row: string[] = []
  let cell = ''
  let quoted = false
  let closed = false
  for (let i = 0; i <= text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === undefined)
        throw new ImportError('Aspas abertas no CSV. Baixe o arquivo original novamente.')
      if (char !== '"') cell += char
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else {
        quoted = false
        closed = true
      }
    } else if (char === ',' || char === '\r' || char === '\n' || char === undefined) {
      if (row.length === allowed.size) throw new ImportError('O CSV contém colunas em excesso.')
      row.push(cell)
      cell = ''
      closed = false
      if (char === ',') continue
      if (char === '\r' && text[i + 1] === '\n') i++
      if (row.length !== 1 || row[0] !== '') yield row
      row = []
    } else if (closed || (char === '"' && cell)) throw new ImportError('Aspas inválidas no CSV.')
    else if (char === '"') quoted = true
    else cell += char
    if (cell.length > 16384) throw new ImportError('Campo excessivo no CSV.')
  }
}

export function parseContactCsv(bytes: Uint8Array, siteUrl: string) {
  if (bytes.length > maxBytes) throw new ImportError('O CSV excede 8 MiB.')
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new ImportError('Use o arquivo CSV original em UTF-8.')
  }
  const origin = URL.parse(siteUrl)
  if (!origin || origin.protocol !== 'https:' || origin.origin !== siteUrl.replace(/\/$/, ''))
    throw new ImportError('Confira a origem HTTPS do site.')
  const rows = records(text)
  const columns = rows.next().value
  if (
    !columns ||
    new Set(columns).size !== columns.length ||
    !expected.every((field) => columns.includes(field)) ||
    columns.some((field) => !allowed.has(field))
  )
    throw new ImportError('Confira o cabeçalho do CSV original do formulário contato.')

  const items: Submission[] = []
  for (const row of rows) {
    if (items.length >= 10000) throw new ImportError('Importe até 10 mil envios por arquivo.')
    if (row.length !== columns.length) throw new ImportError('Quantidade de colunas inconsistente no CSV.')
    const field = (name: string) => row[columns.indexOf(name)]
    const referrer = URL.parse(field('referrer'))
    if (
      !referrer ||
      referrer.origin !== origin.origin ||
      referrer.username ||
      referrer.password ||
      referrer.protocol !== 'https:' ||
      (columns.includes('form-name') && field('form-name') !== 'contato')
    )
      throw new ImportError('Origem ausente ou divergente no CSV. Confira o site e o formulário contato.')
    items.push({
      created_at: field('created_at'),
      data: {
        name: field('name'),
        whatsapp: field('whatsapp'),
        email: field('email'),
        assunto: field('assunto'),
        message: field('message'),
        'bot-field': field('bot-field') ?? ''
      }
    })
  }
  if (!items.length) throw new ImportError('Nenhum envio no CSV.')
  return items
}

export async function importHistory(
  db: Database,
  project: string,
  items: Submission[],
  confirm: (summary: string) => Promise<boolean>
) {
  const run = async (preview: boolean) => {
    let imported = 0
    let skipped = 0
    let invalid = 0
    for (let start = 0; start < items.length; start += 50) {
      const report = await saveLocalSubmissions(db, project, 'csv', items.slice(start, start + 50), preview)
      imported += report.imported
      skipped += report.skipped
      invalid += report.invalid
    }
    return { imported, skipped, invalid }
  }
  const preview = await run(true)
  const count = items.length - preview.invalid - preview.skipped
  const summary = `Total de pedidos ${items.length} · candidatos ${count} · ignorados ${preview.skipped} · inválidos ${preview.invalid}.`
  if (!count || !(await confirm(summary))) return summary + ' Nenhum dado foi gravado.'
  const result = await run(false)
  return `Importados ${result.imported} · ignorados ${result.skipped} · inválidos ${result.invalid}. Confira Entradas → Novas no CRM.`
}

async function loadCsv(path: string, siteUrl: string) {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  if (!/\.csv$/i.test(path)) throw new ImportError('Indique o caminho do arquivo contato.csv.')
  try {
    const file = await open(resolve(root, path), 'r')
    try {
      const info = await file.stat()
      if (!info.isFile() || info.size > maxBytes) throw new ImportError('Use um arquivo CSV de até 8 MiB.')
      return parseContactCsv(await file.readFile(), siteUrl)
    } finally {
      await file.close()
    }
  } catch (error) {
    if (error instanceof ImportError) throw error
    throw new ImportError('Não foi possível ler o CSV. Confira o caminho do arquivo.')
  }
}

async function main(args: string[]) {
  if (args.length > 1 || !process.stdin.isTTY || !process.stderr.isTTY)
    throw new ImportError('No terminal da raiz, execute npm run forms:import -- "caminho do contato.csv".')
  const env = process.env
  const project = env.CRM_SITE_ID
  if (!project || !/^[A-Za-z0-9_-]{1,128}$/.test(project) || (env.SITE_ID && env.SITE_ID !== project))
    throw new ImportError('Confira o projeto do CRM em CRM_SITE_ID.')
  const file = new URL('../../content/settings/business.json', import.meta.url)
  const { siteUrl } = JSON.parse(await readFile(file, 'utf8'))
  if (env.CRM_ORIGIN && env.CRM_ORIGIN !== siteUrl)
    throw new ImportError('O domínio da configuração local diverge do domínio do site.')
  const reader = createInterface({ input: process.stdin, output: process.stderr, historySize: 0 })
  const cancel = new AbortController()
  reader.once('SIGINT', () => cancel.abort())
  reader.once('close', () => cancel.abort())
  const ask = (prompt: string) => reader.question(prompt, { signal: cancel.signal })
  try {
    const path = args[0] ?? (await ask('Caminho do CSV de envios verificados de contato: ')).trim()
    const items = await loadCsv(path.replace(/^"(.+)"$/, '$1'), siteUrl)
    const { db, client } = connection(env)
    try {
      return await importHistory(fromMongo(db, project), project, items, async (summary) => {
        console.log(summary)
        const result = await ask('Confirma a origem e a importação dos pedidos verificados? [s/N] ')
        return /^(s|sim)$/i.test(result.trim())
      })
    } finally {
      await client.close()
    }
  } catch (error) {
    if (cancel.signal.aborted) return 'Importação cancelada.'
    throw error
  } finally {
    reader.close()
  }
}

if (process.argv[1] && relative(process.argv[1], import.meta.filename) === '') {
  try {
    await import('./env.js')
    console.log(await main(process.argv.slice(2)))
  } catch (error) {
    console.error(
      error instanceof ImportError || error instanceof IntakeUnavailable
        ? error.message
        : 'Importação interrompida. Confira npm run db:check. Se algum lote já foi salvo, pode repetir a operação.'
    )
    process.exitCode = 1
  }
}
