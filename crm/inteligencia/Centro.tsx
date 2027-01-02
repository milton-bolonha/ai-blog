import { lazy, Suspense, useEffect, useState } from 'react'
import type { Intelligence } from './privado.js'
import './centro.css'

const Studio = lazy(() => import('./Studio.js'))

export type Client = Pick<import('../src/api.js').Api, 'get' | 'post'>
type Segment = Intelligence['segments'][number]
type Profile = Intelligence['profiles'][number]
const sections = ['Segmentos', 'Empresas', 'Equipamentos'] as const
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const numbers = (index: number) => String(index + 1).padStart(2, '0')

function Resource({ href, label }: { href: string | null; label: string }) {
  return href ? <a href={href} target="_blank" rel="noopener noreferrer">{label} <span aria-hidden="true">↗</span></a> : null
}

function Conversation({ item, data }: { item: Segment; data: Intelligence }) {
  const [copy, setCopy] = useState('')
  const companies = data.profiles.filter(p => p.segments.includes(item.name))
  async function copyQuestion() {
    try {
      await navigator.clipboard.writeText(item.question)
      setCopy('Pergunta copiada.')
    } catch { setCopy('Selecione e copie o texto da pergunta.') }
  }
  return <article className="ic-detail" aria-label={item.name}>
    <span className="ic-key">Palavra-chave · {item.keyword}</span>
    <h2>{item.name}</h2>
    <h3>Com quem falar</h3>
    <p>{item.buyer}</p>
    <div className="ic-question">
      <h3>Para abrir a conversa</h3>
      <blockquote>{item.question}</blockquote>
      <button type="button" className="ic-copy" onClick={copyQuestion}>Copiar pergunta</button>
      <small role="status">{copy}</small>
    </div>
    <h3>Oferta a testar</h3>
    <p>{item.offer}</p>
    {item.creative && <div className="ic-creative">
      <a className="ic-copy" href="/dashboard/ads" onClick={() => {
        try { sessionStorage.setItem('ic-segment', String(data.segments.indexOf(item))) } catch { /* seleção manual */ }
      }}>Ads → Ads · Criar anúncio</a>
    </div>}
    <div className="ic-refs">
      {item.demo && <Resource href={item.demo.href} label={item.demo.label} />}
      <Resource href={item.reading} label="Abrir artigo" />
    </div>
    {companies.length > 0 && <>
      <h3>Referências do setor</h3>
      <div className="ic-refs">{companies.map(p =>
        <Resource key={p.company} href={p.source} label={p.company} />)}</div>
    </>}
  </article>
}

function Segments({ items, data }: { items: Segment[]; data: Intelligence }) {
  const [selected, setSelected] = useState('')
  const current = items.find(row => row.name === selected) ?? items[0]
  return <div className="ic-split">
    <div role="group" aria-label="Escolha um segmento" className="ic-list">
      {items.map((item, index) =>
        <button key={item.name} type="button" aria-pressed={current === item} onClick={() => setSelected(item.name)}>
          <span aria-hidden="true">{numbers(index)}</span>
          <span>{item.name}<small>{item.keyword}</small></span>
        </button>)}
    </div>
    <Conversation key={current.name} item={current} data={data} />
  </div>
}

function Companies({ items }: { items: Profile[] }) {
  function relation(value: string) {
    if (value === 'direto') return 'Concorrente direto'
    return value === 'alternativa' ? 'Alternativa' : 'Relação a verificar'
  }
  return <div className="ic-grid">{items.map(p =>
    <article key={p.company + (p.model || '')} className="ic-detail">
      <span className="ic-key">{relation(p.relation)}</span>
      <h2>{p.company}</h2>
      <p>{p.roles.join(' · ')}</p>
      {(p.offer || p.model) && <h3>{p.offer || p.model}</h3>}
      {p.strength && <p>{p.strength}</p>}
      {p.segments.length > 0 && <p className="ic-note">{p.segments.join(' · ')}</p>}
      <div className="ic-refs"><Resource href={p.source} label={'Fonte · ' + p.checked} /></div>
    </article>)}</div>
}

function Equipment({ items }: { items: Profile[] }) {
  return <div className="ic-grid">{items.map(p =>
    <article key={p.company + p.model} className="ic-detail">
      <span className="ic-key">{p.company}</span>
      <h2>{p.model}</h2>
      <p>{p.strength}</p>
      <dl>{p.features.map(f => <div key={f.name}><dt>{f.name}</dt>
        <dd>{f.value === null ? 'A confirmar' : f.value ? 'Sim' : 'Não'}</dd></div>)}</dl>
      <Resource href={p.source} label={'Ficha técnica · ' + p.checked} />
      <h3>Onde consultar a venda</h3>
      {p.seller ? <Resource href={p.seller.source} label={p.seller.name + ' · ' + p.seller.checked} /> : 'A confirmar'}
    </article>)}</div>
}

function Market({ data }: { data: Intelligence }) {
  const [view, setView] = useState<typeof sections[number]>('Segmentos')
  const [query, setQuery] = useState('')
  const needle = fold(query)
  const segments = data.segments.filter(s => fold([s.name, s.buyer, s.offer, s.keyword, s.question].join(' ')).includes(needle))
  const profiles = data.profiles.filter(p => fold([p.company, p.offer, ...p.roles, p.model, p.strength,
    p.seller?.name, ...p.segments].join(' ')).includes(needle))
  const models = profiles.filter(p => p.model)
  const totals = [data.segments.length, data.profiles.length, data.profiles.filter(p => p.model).length]
  const size = view === 'Segmentos' ? segments.length : view === 'Empresas' ? profiles.length : models.length
  return <>
    <div className="ic-tools">
      <div role="group" aria-label="Explorar mercado" className="ic-nav">
        {sections.map((tab, i) => <button key={tab} type="button" aria-pressed={view === tab}
          onClick={() => { setView(tab); setQuery('') }}>{tab} <span>{totals[i]}</span></button>)}
      </div>
      <input type="search" value={query} maxLength={100} aria-label="Pesquisar nesta seção"
        placeholder={'Buscar em ' + view.toLowerCase()} onChange={event => setQuery(event.target.value)} />
    </div>
    <p className="ic-note">{view === 'Equipamentos'
      ? 'Compare as fichas dos fabricantes. Confirme o estoque e a assistência com a loja.'
      : 'Hipóteses comerciais para a equipe. As empresas citadas são referências de mercado, sem interesse de compra confirmado.'}</p>
    {!size ? <p role="status" className="ic-empty">{query
      ? 'Nenhum resultado. Tente outro termo.' : 'Sem registros para esta edição.'}</p>
      : view === 'Segmentos' ? <Segments items={segments} data={data} />
      : view === 'Empresas' ? <Companies items={profiles} /> : <Equipment items={models} />}
  </>
}

export default function Centro({ client, adsRoute = false }: { client: Client; adsRoute?: boolean }) {
  const [data, setData] = useState<Intelligence>()
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    setError(false)
    setData(undefined)
    client.get<Intelligence>('inteligencia')
      .then(result => { if (active) setData(result) })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [client, retry])
  return <section className="ic" aria-label="Inteligência comercial">
    {error ? <div className="ic-empty" role="alert">
      <p>Não foi possível abrir o centro. Confira o acesso e o cadastro desta edição.</p>
      <button type="button" className="ic-copy" onClick={() => setRetry(n => n + 1)}>Tentar novamente</button>
    </div> : !data ? <p role="status">Carregando segmentos e empresas…</p>
      : adsRoute ? <Suspense fallback={<p role="status">Abrindo editor…</p>}>
        <Studio data={data} client={client} />
      </Suspense> : <Market data={data} />}
  </section>
}
