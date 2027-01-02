import { useEffect, useRef, useState } from 'react'
import type { Intelligence } from './privado.js'
import { variantsFor, type Report } from './sinais.js'
import { destination, drawAd, heights } from './arte.js'
import AnunciosPesquisados, { type Inspiration } from './AnunciosPesquisados.js'
import { inspire, suggestAudience } from './inspiracao.js'
import type { Client } from './Centro.js'
import { Megaphone, Search } from 'lucide-react'

type Segment = Intelligence['segments'][number]
type Creative = NonNullable<Segment['creative']>
const choices = ['Feed', 'Quadrado', 'Story']
const count = (n: number) => n === 1 ? '1 anúncio' : n + ' anúncios'

function loadImage(src: string) {
  if (!/^\/[a-z\d_-]+\.(?:jpg|webp|png)$/i.test(src)) return Promise.resolve(null)
  const image = new Image()
  image.src = src
  return image.decode().then(() => image).catch(() => null)
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

function Editor({ data, ad, reading, idea }: {
  data: Intelligence; ad: Creative; reading?: Report['segments'][number]; idea?: ReturnType<typeof inspire>
}) {
  const variants = variantsFor(ad, reading)
  if (idea) variants.unshift(idea)
  const [drafts, setDrafts] = useState(() => variants.map(row => ({ ...row, cta: ad.cta })))
  const [active, setActive] = useState(0)
  const [height, setHeight] = useState<number>(1350)
  const [artwork, setArtwork] = useState<HTMLImageElement | null>()
  const [feedback, setFeedback] = useState('')
  const [failure, setFailure] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = drafts[active]
  const link = destination(ad.url, current.angle)
  const copy = [current.headline, current.body, current.cta, link].join('\n\n')
  const stem = 'anuncio-' + new URL(ad.url).pathname.split('/').filter(Boolean).at(-1) + '-' + current.angle
  const empty = !current.headline.trim() || !current.body.trim() || !current.cta.trim()
  const disabled = empty || !!failure || artwork === undefined

  useEffect(() => {
    let mounted = true
    Promise.all([loadImage(ad.artwork), document.fonts.ready]).then(([image]) => {
      if (mounted) setArtwork(image)
    })
    return () => { mounted = false }
  }, [ad.artwork])

  useEffect(() => {
    setFeedback('')
    const target = canvas.current
    if (artwork === undefined || !target || empty) return
    try {
      drawAd(target, { ...current, height, site: data.site, brand: data.brand, product: ad.product, image: artwork })
      setFailure('')
    } catch {
      setFailure('A arte não coube. Encurte o texto ou mude o formato.')
    }
  }, [current, artwork, data.site, data.brand, ad.product, height, empty])

  function field(key: 'headline' | 'body' | 'cta', value: string) {
    setDrafts(old => old.map((row, i) => i === active ? { ...row, [key]: value } : row))
  }

  function save() {
    canvas.current?.toBlob(blob => {
      if (blob) download(blob, stem + '-1080x' + height + '.png')
      else setFeedback('Falha ao salvar a imagem. Tente novamente.')
    }, 'image/png')
  }

  const hits = reading?.angles.find(a => a.value === current.angle)?.total || 0
  return <div className="ic-editor">
    <div className="ic-detail">
      <span className="ic-key">{ad.product}</span>
      <h3>Argumento do anúncio</h3>
      <div className="ic-options" role="group" aria-label="Argumento">
        {variants.map((row, i) => <button type="button" key={row.angle + i}
          onClick={() => setActive(i)} aria-pressed={active === i}>
          {idea && i === 0 ? 'Sugestão' : String.fromCharCode(65 + i - Number(!!idea))} · {row.angle}</button>)}
      </div>
      <p className="ic-note">{idea && active === 0 ? idea.reason : reading?.total
        ? count(hits) + ' com esse argumento em ' + reading.total + ' do segmento. Frequência não mede vendas.'
        : 'Sem evidências para este segmento. A ordem segue a sugestão editorial.'}</p>
      <label htmlFor="ic-headline">Título</label>
      <textarea id="ic-headline" rows={2} value={current.headline} maxLength={48} onChange={e => field('headline', e.target.value)} />
      <label htmlFor="ic-body">Texto</label>
      <textarea id="ic-body" rows={3} value={current.body} maxLength={105} onChange={e => field('body', e.target.value)} />
      <label>Chamada<input value={current.cta} maxLength={25} onChange={e => field('cta', e.target.value)} /></label>
      <label>Destino da campanha<input value={link} readOnly onFocus={e => e.target.select()} /></label>
      <button type="button" className="ic-reset" onClick={() => setDrafts(old =>
        old.map((row, i) => i === active ? { ...variants[i], cta: ad.cta } : row))}>Restaurar texto original</button>
    </div>
    <div className="ic-detail ic-preview">
      <div className="ic-options" role="group" aria-label="Formato da arte">
        {heights.map((value, i) => <button type="button" key={value} onClick={() => setHeight(value)}
          aria-pressed={value === height}>{choices[i]}</button>)}
      </div>
      <div className="ic-sheet">
        <canvas ref={canvas} hidden={disabled} aria-label={'Anúncio de ' + ad.product + ' · ' + current.headline} />
        {disabled && <p role="status">{empty ? 'Preencha os três textos.' : failure || 'Preparando imagem…'}</p>}
      </div>
      <p className="ic-note">1080 × {height} px{artwork === null ? ' · Ilustração alternativa' : ''}</p>
      <div className="ic-options">
        <button type="button" className="ic-copy" onClick={save} disabled={disabled}>Baixar PNG</button>
        <button type="button" disabled={disabled}
          onClick={() => download(new Blob([copy], { type: 'text/plain;charset=utf-8' }), stem + '.txt')}>Baixar legenda</button>
      </div>
      {feedback && <p role="status">{feedback}</p>}
    </div>
  </div>
}

export default function Studio({ data, client }: { data: Intelligence & { signals?: Report }; client: Client }) {
  const options = data.segments.filter(s => s.creative)
  const [selected, setSelected] = useState(() => {
    try {
      const position = sessionStorage.getItem('ic-segment')
      sessionStorage.removeItem('ic-segment')
      return position === null ? '' : data.segments[Number(position)]?.name ?? ''
    } catch { return '' }
  })
  const [editing, setEditing] = useState(Boolean(selected))
  const [reference, setReference] = useState<Inspiration>()
  const [revision, setRevision] = useState(0)
  const editorTitle = useRef<HTMLHeadingElement>(null)
  const suggestion = reference && !selected ? suggestAudience(options, reference.row, reference.term) : ''
  const item = options.find(o => o.name === (selected || suggestion)) ?? options[0]
  const reading = data.signals?.segments.find(r => r.name === item?.name)
  let idea: ReturnType<typeof inspire> | undefined
  if (item && reference) {
    try { idea = inspire(item, reference.row, reference.term) } catch { /* usar as propostas cadastradas */ }
  }

  function create(inspiration: Inspiration) {
    setReference(inspiration)
    setRevision(n => n + 1)
    setEditing(true)
    requestAnimationFrame(() => {
      editorTitle.current?.focus({ preventScroll: true })
      editorTitle.current?.scrollIntoView({ block: 'center' })
    })
  }

  return <div className="ic-studio">
    <div className="ad-toolbar">
      <div role="group" aria-label="Ferramentas de anúncios" className="ic-nav">
        <button type="button" aria-pressed={!editing} onClick={() => setEditing(false)}>
          <Search size={16} aria-hidden /> Pesquisar anúncios
        </button>
        <button type="button" aria-pressed={editing} onClick={() => setEditing(true)}>
          <Megaphone size={16} aria-hidden /> Meu anúncio
        </button>
      </div>
      <a href="/dashboard/inteligencia">Centro de Inteligência</a>
    </div>
    <div hidden={editing}>
      <AnunciosPesquisados client={client} market={data.market} choose={create} />
    </div>
    <div hidden={!editing}>
      <h2 tabIndex={-1} ref={editorTitle}>{reference ? 'Seu anúncio a partir da referência' : 'Crie um anúncio para o seu público'}</h2>
      {reference && <div className="ad-source">
        <div><strong>{reference.row.advertiser || reference.row.name}</strong>
          <p>{reference.row.title}</p></div>
        <button type="button" className="ic-reset" onClick={() => setReference(undefined)}>Remover referência</button>
      </div>}
      {reference && !idea && <p role="alert">Não foi possível gerar uma variação. Confira as propostas desta oferta.</p>}
      <p>Ajuste o público, o texto e o formato. Baixe a arte antes de mudar de público, gerar outra sugestão ou sair.</p>
      <div className="ic-tools">
        <label>Público<select value={item?.name ?? ''} onChange={e => setSelected(e.target.value)}>
          {options.map(s => <option key={s.name}>{s.name}</option>)}
        </select></label>
        {suggestion && <small>Público sugerido pelos termos da referência e da busca.</small>}
        {data.signals && <span className="ic-key">Radar de {new Date(data.signals.generatedAt).toLocaleDateString('pt-BR')}</span>}
      </div>
      {item?.creative ? <Editor key={JSON.stringify([item.name, revision, !!idea])} data={data}
        ad={item.creative} reading={reading} idea={idea} /> : <p role="status">Nenhuma oferta cadastrada para anúncios.</p>}
    </div>
  </div>
}
