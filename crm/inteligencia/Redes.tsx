import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Download, Images, Share2 } from 'lucide-react'
import { loadStory, type Story } from '../../blog/src/lib/load-story.js'
import { formats, prepareCards, type Format } from '../../blog/src/lib/social-cards.mjs'
import business from '../../content/settings/business.json' with { type: 'json' }
import logos from '../../content/settings/logos.json' with { type: 'json' }
import './centro.css'
import './redes.css'

type Article = { slug: string; title: string }
type ImageCard = { file: File; url: string }
const root = '/dashboard/redes'
const { brandName, siteUrl } = business
const { markLogo } = logos
const host = new URL(siteUrl).host
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

async function articles(signal: AbortSignal): Promise<Article[]> {
  const response = await fetch('/blog/amp/indice-social.json', {
    signal, credentials: 'omit', mode: 'same-origin', redirect: 'error', cache: 'no-cache'
  })
  if (!response.ok) throw Error()
  const data = await response.json()
  if (!Array.isArray(data) || !data.every(item =>
    typeof item?.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) &&
    typeof item.title === 'string' && item.title.trim()
  )) throw Error()
  return data
}

function ArticleList({ items }: { items: Article[] }) {
  const [query, setQuery] = useState('')
  const words = fold(query).split(/\s+/)
  const results = items.filter(item => {
    const key = fold(item.title + ' ' + item.slug)
    return words.every(word => key.includes(word))
  })
  return <>
    <div className="ic-tools">
      <p>Escolha um artigo para criar as imagens e a legenda.</p>
      <input type="search" placeholder="Buscar por título ou tema" aria-label="Buscar artigo"
        value={query} onChange={event => setQuery(event.target.value)} />
    </div>
    <div className="ic-note" role="status">
      {results.length ? results.length === 1 ? '1 artigo' : results.length + ' artigos' : 'Nenhum artigo encontrado.'}
    </div>
    <div className="ic-grid">
      {results.map(item => <a key={item.slug} className="ic-detail rs-article" href={root + '/' + item.slug}>
        <Images size={20} aria-hidden />{item.title}<ChevronRight size={18} aria-hidden />
      </a>)}
    </div>
  </>
}

function useCards(story: Story, format: Format) {
  const [cards, setCards] = useState<ImageCard[]>([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const urls: string[] = []
    prepareCards({
      story, format, host, brand: brandName, mark: markLogo, signal: controller.signal,
      onCard(file) {
        const url = URL.createObjectURL(file)
        urls.push(url)
        setCards(current => [...current, { file, url }])
      }
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => {
      controller.abort()
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [story, format])
  return { cards, failed }
}

function canShare(files: File[]) {
  try {
    return Boolean(files.length && typeof navigator.share === 'function' && navigator.canShare?.({ files }))
  } catch {
    return false
  }
}

async function downloadZip(name: string, caption: string, files: File[]) {
  const { zipSync, strToU8 } = await import('fflate')
  const entries: Record<string, Uint8Array> = { 'legenda.txt': strToU8(caption) }
  await Promise.all(files.map(async file => {
    entries[file.name] = new Uint8Array(await file.arrayBuffer())
  }))
  const zip = new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], { type: 'application/zip' })
  const anchor = document.createElement('a')
  anchor.download = name + '.zip'
  anchor.href = URL.createObjectURL(zip)
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(anchor.href), 30000)
}

function Gallery({ story, format, retry }: { story: Story; format: Format; retry: () => void }) {
  const [index, setIndex] = useState(0)
  const [message, setMessage] = useState('')
  const [packing, setPacking] = useState(false)
  const { cards, failed } = useCards(story, format)
  const count = format.id === 'summary' ? 1 : story.pages.length
  const card = cards[index]
  const ready = cards.length === count
  const files = cards.map(item => item.file)
  const page = story.pages[index]
  const first = story.pages[0]
  const link = new URL('/blog/' + encodeURIComponent(story.slug) + '/', siteUrl).href
  const caption = [first.title, first.text, brandName + ' · ' + link].filter(Boolean).join('\n\n')

  async function share(selected: File[]) {
    setMessage('')
    try {
      await navigator.share({ files: selected })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        setMessage('Baixe as imagens e escolha os arquivos no aplicativo.')
    }
  }

  async function pack() {
    setPacking(true)
    setMessage('')
    try {
      await downloadZip(story.slug + '-' + format.id, caption, files)
    } catch {
      setMessage('Não foi possível criar o ZIP. Baixe cada tela separadamente.')
    } finally {
      setPacking(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(caption)
      setMessage('Legenda copiada com o link do artigo.')
    } catch {
      setMessage('Selecione e copie o texto da legenda.')
    }
  }

  if (failed) return <Failure message="O navegador não conseguiu gerar este formato. Tente outro formato ou recarregue a arte." retry={retry} />
  return <div className="rs-gallery">
    <div className="rs-preview">
      {card ? <img src={card.url} width={1080} height={format.height} alt={
        format.id === 'summary' ? 'Resumo de ' + first.title : page.title + '. ' + page.text
      } /> : <span role="status">Preparando imagem…</span>}
    </div>
    <div className="rs-actions">
      <div className="rs-pager">
        {count > 1 && <button type="button" aria-label="Imagem anterior" disabled={!index}
          onClick={() => setIndex(index - 1)}><ChevronLeft size={18} /></button>}
        <span aria-live="polite">{count === 1 ? format.label : (index + 1) + ' de ' + count} · 1080 × {format.height}</span>
        {count > 1 && <button type="button" aria-label="Próxima imagem" disabled={!cards[index + 1]}
          onClick={() => setIndex(index + 1)}><ChevronRight size={18} /></button>}
      </div>
      {card && <a className="ic-copy" href={card.url} download={card.file.name}>
        <Download size={17} aria-hidden />Baixar imagem PNG
      </a>}
      {count > 1 && <button type="button" disabled={!ready || packing} onClick={pack}>
        {packing ? 'Criando ZIP…' : ready ? 'Baixar todas em ZIP' : 'Preparando ' + cards.length + ' de ' + count + '…'}
      </button>}
      {card && canShare([card.file]) && <button type="button" onClick={() => share([card.file])}>
        <Share2 size={16} aria-hidden />Compartilhar imagem
      </button>}
      {ready && count > 1 && canShare(files) &&
        <button type="button" onClick={() => share(files)}>Compartilhar todas</button>}
      <p className="rs-caption">{caption}</p>
      <button type="button" onClick={copy}><Copy size={16} aria-hidden />Copiar legenda e link</button>
      <div role="status">{message}</div>
    </div>
  </div>
}

function Failure({ message, retry }: { message: string; retry: () => void }) {
  return <div role="alert" className="ic-empty">
    <p className="ic-note">{message}</p>
    <button type="button" className="ic-copy" onClick={retry}>Tentar novamente</button>
  </div>
}

function Editor({ item }: { item: Article }) {
  const [story, setStory] = useState<Story>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [format, setFormat] = useState(formats[0])
  useEffect(() => {
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    loadStory(item.slug, signal).then(data => {
      if (!controller.signal.aborted) setStory(data)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [item.slug, attempt])

  function retry() {
    setFailed(false)
    setAttempt(value => value + 1)
  }

  if (failed) return <Failure message="O Story deste artigo está indisponível. Confira a publicação no blog." retry={retry} />
  if (!story) return <p role="status">Abrindo o artigo…</p>
  return <section className="ic-detail" aria-label="Imagens para redes">
    <h2>{item.title}</h2>
    <div role="group" aria-label="Formato da imagem" className="ic-options">
      {formats.map(option => <button key={option.id} type="button" aria-pressed={format === option}
        onClick={() => setFormat(option)}>{option.label}</button>)}
    </div>
    <Gallery key={format.id + attempt} story={story} format={format} retry={retry} />
  </section>
}

function Directory({ slug, retry }: { slug?: string; retry: () => void }) {
  const [items, setItems] = useState<Article[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    articles(AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])).then(data => {
      if (!controller.signal.aborted) setItems(data)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [])

  if (failed) return <Failure message="Não foi possível carregar o índice de artigos do blog." retry={retry} />
  if (!items) return <p role="status">Carregando os artigos publicados…</p>
  if (!slug) return <ArticleList items={items} />
  const item = items.find(article => article.slug === slug)
  if (!item) return <p role="alert">Este artigo não consta nas publicações do blog.</p>
  return <Editor key={item.slug} item={item} />
}

export default function Redes({ slug }: { slug?: string }) {
  const [attempt, setAttempt] = useState(0)
  return <div className="ic rs">
    {slug && <a className="rs-back" href={root}><ChevronLeft size={16} aria-hidden />Todos os artigos</a>}
    <Directory key={attempt} slug={slug} retry={() => setAttempt(value => value + 1)} />
  </div>
}
