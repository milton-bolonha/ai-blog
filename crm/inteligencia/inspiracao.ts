import type { Intelligence } from './privado.js'
import type { References } from './referencias.js'

type Segment = Intelligence['segments'][number]
type Reference = References['matches'][number]

// A referência só fornece sinais para escolher um argumento. Até a chamada e
// o identificador da campanha precisam vir da oferta da própria edição.
const cues = new Map([
  ['rapidez', /\b(?:rapid\w*|agil\w*|express\w*|no mesmo dia|em \d+ (?:dias?|horas?)|fast)\b/],
  ['qualidade', /\b(?:qualidade|precisao|acabamento|premium|calidad|quality)\b/],
  ['personalização', /\b(?:personaliz\w*|sob medida|exclusiv\w*|custom\w*)\b/],
  ['experiência', /\b(?:experiencia|especialistas?|anos de mercado|experience)\b/],
  ['suporte', /\b(?:suporte|atendimento|consultoria|support|soporte)\b/],
  ['garantia', /\b(?:garantia|garantido|warranty|guarantee)\b/]
])

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

// Sempre respeitar a escolha explícita da equipe. Uma ocorrência isolada de
// "impressão" não deve se sobrepor a uma expressão cadastrada como "capa dura".
export function suggestAudience(segments: Segment[], reference: Reference, term: string) {
  const fields = [term, reference.title, reference.body].map(text => ' ' + normalize(text) + ' ')
  let selected = '', best = 0
  for (const segment of segments) {
    const terms = new Set([segment.keyword, ...(segment.creative?.terms ?? [])].map(normalize))
    let score = 0
    for (const keyword of terms) {
      if (!keyword) continue
      const weight = Math.min(4, keyword.split(' ').length)
      fields.forEach((text, i) => {
        if (text.includes(' ' + keyword + ' ')) score += (3 - i) * weight
      })
    }
    if (score > best) {
      selected = segment.name
      best = score
    }
  }
  return selected
}

function initial(value: string, upper = false) {
  if (/^\p{Lu}{2}/u.test(value)) return value
  return (upper ? value.charAt(0).toUpperCase() : value.charAt(0).toLowerCase()) + value.slice(1)
}

function hook(angle: string, topic: string) {
  if (!topic) return ''
  switch (angle) {
    case 'rapidez': return 'Por onde começar? ' + topic
    case 'qualidade': return topic + ' em detalhes'
    case 'personalização': return topic + ' para cada cliente'
    case 'experiência': return topic + ' no dia a dia'
    case 'suporte': return 'Dúvidas sobre ' + initial(topic) + '?'
    default: return topic + ' com atenção a cada etapa'
  }
}

export function inspire(segment: Segment, reference: Reference, term: string) {
  const ad = segment.creative
  if (!ad?.variants.length || !ad.cta.trim() || ad.cta.length > 25) throw Error('Confira a oferta do segmento.')

  const title = normalize(reference.title)
  const body = normalize(reference.body)
  const query = normalize(term)
  const words = new Set((title + ' ' + body).split(' '))
  // A mensagem da peça pesa mais que a consulta. Em empate, vale a ordem editorial.
  const ranked = ad.variants.filter(row => cues.has(row.angle)).map(row => {
    const cue = cues.get(row.angle)!
    const source = cue.test(title) ? 3 : cue.test(body) ? 2 : cue.test(query) ? 1 : 0
    const terms = new Set(normalize(row.headline + ' ' + row.body).split(' '))
    const overlap = [...terms].filter(w => w.length >= 5 && words.has(w) &&
      !/^(antes|depois|pelos|pelas|sobre|sempre|outra|quando|cliente|primeiro)$/.test(w)).length
    return { row, source, overlap }
  }).sort((a, b) => b.source - a.source || b.overlap - a.overlap)
  if (!ranked.length) throw Error('Confira os argumentos da oferta.')

  const { row, source, overlap } = ranked[0]
  const reason = source >= 2 ? 'A peça sugere ' + row.angle + '. A proposta usa a oferta deste público.'
    : source ? 'A busca sugere ' + row.angle + '. A peça não destaca um argumento da oferta.'
      : overlap ? 'A proposta de ' + row.angle + ' tem termos em comum com a peça.'
        : 'Sem sinal em comum. Usamos a primeira proposta do público escolhido.'

  // Gerar uma abertura a partir da demonstração ou da palavra-chave cadastrada.
  // Não interpolar nenhum termo de pesquisa, preço ou texto do anunciante.
  const demo = segment.demo?.label.trim()
  const topic = initial(segment.keyword.trim(), true)
  const question = demo && 'Que tal ' + initial(demo) + '?'
  function original(text: string, max: number) {
    const normalized = normalize(text)
    return normalized.length > 0 && text.length <= max && !title.includes(normalized) && !body.includes(normalized)
  }
  const headline = [reference.title.includes('?') && question, hook(row.angle, topic), question,
    row.headline, ad.product].find((text): text is string => !!text && original(text, 48))
  const action = row.body.split(/(?<=[.!?])\s+/)[0]
  const copy = [original(row.body, 105) && 'Na prática, ' + initial(row.body), row.body,
    question, action, ad.product].find((text): text is string => !!text && original(text, 105) && text !== headline)
  if (!headline || !copy) throw Error('Revise os textos da oferta para gerar outra variação.')
  return { angle: row.angle, headline, body: copy, cta: ad.cta, reason }
}
