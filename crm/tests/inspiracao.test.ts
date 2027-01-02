import assert from 'node:assert/strict'
import test from 'node:test'
import { inspire, suggestAudience } from '../inteligencia/inspiracao.js'
import { snapshot } from '../inteligencia/privado.js'

const reference = (title: string, body = '') =>
  ({ name: 'Meta', title, body, advertiser: 'Marca Externa', href: undefined, selected: false })
const segments = snapshot()!.segments

test('seleciona o público da edição apenas quando há um termo cadastrado', () => {
  assert.equal(suggestAudience(segments, reference('Impressão de livros'), 'capa dura'), segments[4].name)
  assert.equal(suggestAudience(segments, reference('Design gráfico'), 'PDF para impressão'), segments[1].name)
  assert.equal(suggestAudience(segments, reference('Entrega rápida'), 'pizza'), '')
})

test('a promessa de uma referência não vira afirmação da marca', () => {
  const result = inspire(segments[0], reference('QUALIDADE a 90% de desconto', 'entrega rápida'), 'rápida')
  assert.equal(result.angle, 'qualidade')
  assert.match(result.reason, /peça sugere qualidade/)
  assert.doesNotMatch(JSON.stringify(result), /90%|desconto|Marca Externa|entrega rápida/)
  assert.equal(inspire(segments[0], reference('Alguma dúvida?', 'Envio no mesmo dia'), 'qualidade').angle, 'rapidez')
})

test('a justificativa diferencia pesquisa, mensagem do anúncio e ordem editorial', () => {
  const blank = reference('Semelhante')
  const selected = inspire(segments[1], blank, 'opções PERSONALIZADAS')
  assert.equal(selected.angle, 'personalização')
  assert.match(selected.reason, /busca sugere/)
  assert.match(inspire(segments[1], reference('Confira a sangria'), '').reason, /termos em comum/)
  const base = inspire(segments[1], blank, 'outra área')
  assert.match(base.reason, /Sem sinal/)
  assert.equal(base.angle, segments[1].creative!.variants[0].angle)
  assert.notEqual(selected.headline, base.headline)
})

test('gera variações do cadastro, sem incorporar texto nem URLs de terceiros', () => {
  for (const segment of segments) {
    const creative = segment.creative!
    for (const variant of creative.variants) {
      const result = inspire(segment, reference(variant.angle + ' https://site.example', 'COMPRE JÁ'), 'Oferta falsa')
      assert.equal(result.angle, variant.angle)
      assert.equal(result.cta, creative.cta)
      assert.notEqual(result.headline, variant.headline)
      assert.doesNotMatch(JSON.stringify(result), /site\.example|COMPRE JÁ|Oferta falsa/)
      assert.ok(result.headline.length > 0 && result.headline.length <= 48)
      assert.ok(result.body.length > 0 && result.body.length <= 105)
      assert.ok(result.cta.length > 0 && result.cta.length <= 25)
    }
  }
  assert.throws(() => inspire({ ...segments[0], creative: null }, reference(''), ''), /oferta/)
})
