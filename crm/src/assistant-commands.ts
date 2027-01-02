import type { Day, Filter } from '../shared.js'

export const tags = ['#hoje', '#atrasados', '#novas', '#propostas', '#funil', '#resumo'] as const
export type Tag = (typeof tags)[number]
export type Answer = { text: string; filter?: Filter; board?: boolean }

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
const forbidden = /\b(apague|apagar|exclu\w*|delet\w*|alter\w*|cancel\w*|envie|enviar|mude|transfer\w*)\b/
export function classify(input: string): Tag | null {
  const query = normalize(input)
  if (forbidden.test(query)) return null
  if (/atras|vencid|urgente/.test(query)) return '#atrasados'
  if (/propost|negociac/.test(query)) return '#propostas'
  if (/\bnov[ao]s?\b|entrada|fila|assumir/.test(query)) return '#novas'
  if (/hoje|retorno|agenda/.test(query)) return '#hoje'
  if (/funil|kanban|oportunidade|venda/.test(query)) return '#funil'
  if (/resumo|situacao|prioridade|meu dia/.test(query)) return '#resumo'
  return nearestIntent(query)
}

// Small local nearest-neighbour classifier. Train only on generic examples.
const examples: Record<Tag, string[]> = {
  '#hoje': [
    'quais compromissos tenho para esta tarde',
    'mostrar ligacoes desta manha',
    'quem preciso ligar ainda',
    'quais tarefas restam para esta data'
  ],
  '#atrasados': [
    'pendencias fora do prazo',
    'ligacoes que ficaram para tras',
    'quem ja deveria ter recebido uma ligacao',
    'compromissos com prazo estourado'
  ],
  '#novas': [
    'pedidos sem responsavel',
    'quem esta aguardando atendimento',
    'quantos pedidos chegaram pelo site',
    'contatos sem dono'
  ],
  '#propostas': [
    'orcamentos em aberto',
    'quantas cotacoes foram enviadas',
    'ofertas aguardando resposta',
    'orcamentos enviados sem resposta'
  ],
  '#funil': [
    'como estao os negocios',
    'balanco comercial por etapa',
    'quantos negocios foram fechados',
    'quadro comercial de ganhos e perdas'
  ],
  '#resumo': [
    'por onde comecar',
    'qual a visao geral',
    'como esta a operacao',
    'panorama da equipe',
    'organizar minhas prioridades'
  ]
}
const words = (text: string) =>
  new Set(
    text
      .split(/[^a-z]+/)
      .filter(
        (w) =>
          w.length > 2 &&
          !/^(para|quais|quem|esta|das|dos|uma|com|qual|como|que|por|tenho|foram|quantos|quantas)$/.test(w)
      )
  )
const training = tags.flatMap((tag) => examples[tag].map((sample) => ({ tag, tokens: words(sample) })))
function nearestIntent(text: string): Tag | null {
  const query = words(text)
  let best: Tag | null = null,
    score = 0.54
  for (const { tag, tokens } of training) {
    let common = 0
    for (const token of tokens) if (query.has(token)) common++
    if (!common) continue
    const cosine = common / Math.sqrt(tokens.size * query.size)
    if (cosine > score) {
      best = tag
      score = cosine
    } else if (cosine === score && best !== tag) best = null
  }
  return best
}

export function answer(tag: Tag | null, { counts: c, funnel: f }: Day): Answer {
  switch (tag) {
    case '#novas':
      return {
        text:
          'Entradas sem responsável na fila comum agora → ' + c.new + '. Abra a fila para assumir um pedido.',
        filter: 'new'
      }
    case '#hoje':
      return {
        text:
          'Retornos que ainda não venceram e estão marcados para hoje → ' +
          c.today +
          '. Atrasados são contados à parte.',
        filter: 'today'
      }
    case '#atrasados':
      return {
        text: c.overdue
          ? 'Há ' +
            c.overdue +
            ' retorno(s) em atraso. Comece pelo mais antigo e registre o combinado na ficha.'
          : 'Todos os retornos estão em dia.',
        filter: 'overdue'
      }
    case '#propostas':
      return {
        text:
          'Propostas abertas → ' +
          c.proposals +
          '. São ' +
          f.proposal +
          ' enviadas e ' +
          f.negotiation +
          ' em negociação.',
        filter: 'proposals'
      }
    case '#funil':
      return {
        text:
          'O funil tem ' +
          f.conversation +
          ' em conversa, ' +
          f.proposal +
          ' com proposta enviada, ' +
          f.negotiation +
          ' em negociação, ' +
          f.won +
          ' ganha(s) e ' +
          f.lost +
          ' perdida(s).',
        board: true
      }
    case '#resumo':
      return {
        text:
          'Atrasos · ' +
          c.overdue +
          '\nRetornos hoje · ' +
          c.today +
          '\nNovas entradas · ' +
          c.new +
          '\nPropostas abertas · ' +
          c.proposals,
        filter: c.overdue ? 'overdue' : c.today ? 'today' : c.new ? 'new' : 'proposals'
      }
    default:
      return {
        text: 'Posso consultar a fila, os retornos e o funil. Escolha uma das funções acima. Alterações são feitas na ficha.'
      }
  }
}

// Optional on-device intent classification. Never supply entries, identifiers or credentials to a model.
type LocalModel = {
  // Optional, nonstandard metadata. Chrome warns even on availability() for unsupported languages.
  supportedLanguages?: readonly string[]
  availability: (options: object) => Promise<string>
  create: (options: object) => Promise<{ prompt: (text: string) => Promise<string>; destroy: () => void }>
}
export async function availableModel(
  model = (globalThis as typeof globalThis & { LanguageModel?: LocalModel }).LanguageModel
) {
  try {
    const language = model?.supportedLanguages?.find((lang) => /^pt(-BR)?$/i.test(lang))
    if (!model || !language) return null
    const options = {
      expectedInputs: [{ type: 'text', languages: [language] }],
      expectedOutputs: [{ type: 'text', languages: [language] }]
    }
    if ((await model.availability(options)) !== 'available') return null
    return { create: () => model.create({ ...options, signal: AbortSignal.timeout(10000) }) }
  } catch {
    return null
  }
}
export async function infer(input: string, model?: Awaited<ReturnType<typeof availableModel>>) {
  const direct = classify(input)
  if (direct || input.startsWith('#') || forbidden.test(normalize(input))) return direct
  // Abrir a gaveta e usar atalhos não requer consultar os idiomas do navegador.
  const local = model === undefined ? await availableModel() : model
  if (!local) return null
  const session = await local.create()
  try {
    const result = await session.prompt(
      'Classifique a dúvida de leitura sobre um CRM com só uma etiqueta: ' +
        tags.join(', ') +
        '. Para outros pedidos, responda NENHUMA. Pergunta: ' +
        JSON.stringify(input)
    )
    return tags.find((t) => t === result.trim()) ?? null
  } finally {
    session.destroy()
  }
}
