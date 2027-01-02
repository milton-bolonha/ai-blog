import assert from 'node:assert/strict'
import test from 'node:test'
import { parseContactCsv } from '../scripts/forms-import.js'

const origin = 'https://site.example.test'
const header = '"name","whatsapp","email","assunto","message","ip","user_agent","referrer","created_at"'
const body =
  '"Pessoa, ""A""","+5516912345678","","Kit Completo","Dúvida, execução\r\nSegunda linha.",' +
  '"192.0.2.1","Browser","' +
  origin +
  '/contato/?privado=1","2025-07-04T13:00:00.288Z"'
const parse = (text: string) => parseContactCsv(Buffer.from(text), origin)

test('CSV aceita UTF-8, BOM, aspas duplas e quebras internas sem reter dados do navegador', () => {
  const rows = parse('\ufeff' + header + '\r\n' + body + '\r\n\r\n' + body)
  assert.equal(rows.length, 2)
  assert.deepEqual(rows[0], {
    created_at: '2025-07-04T13:00:00.288Z',
    data: {
      name: 'Pessoa, "A"',
      whatsapp: '+5516912345678',
      email: '',
      assunto: 'Kit Completo',
      message: 'Dúvida, execução\r\nSegunda linha.',
      'bot-field': ''
    }
  })
  assert.doesNotMatch(JSON.stringify(rows), /192\.0\.2\.1|Browser|privado/)
})

test('CSV rejeita arquivo malformado, coluna arbitrária, origem divergente e lote misto', () => {
  const first = header + '\n' + body
  for (const malformed of [
    '',
    header,
    first + 'x',
    first.slice(0, -1),
    first + ',extra',
    first.replace('"name"', '"outro"'),
    first.replace('"ip"', '"email"'),
    first.replace('"ip"', '"__proto__"'),
    first.replace('Browser', 'x'.repeat(16385)),
    first.replace(origin, ''),
    first.replace(origin, 'https://user@site.example.test'),
    first.replace(origin, 'http://site.example.test'),
    first.replace(origin, 'blob:' + origin),
    first + '\n' + body.replace(origin, origin + '.outro'),
    first.replace('"ip"', '"form-name"')
  ])
    assert.throws(
      () => parse(malformed),
      (error: Error) => !/192\.0|Pessoa|segredo|privado/i.test(error.message)
    )
  assert.throws(() => parseContactCsv(Buffer.from([255]), origin), /UTF-8/)
  assert.throws(() => parseContactCsv(Buffer.alloc(8 * 1024 * 1024 + 1), origin), /8 MiB/)
})
