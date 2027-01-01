// O navegador e o terminal usam a mesma composição em pixels. Não há upload.
export const heights = [1350, 1080, 1920] as const

export function destination(url: string, angle: string) {
  const link = new URL(url)
  if (link.protocol !== 'https:' || link.username || link.password || link.hash || link.search) {
    throw new Error('Confira a página do produto.')
  }
  link.searchParams.set('utm_source', 'social')
  link.searchParams.set('utm_medium', 'paid_social')
  link.searchParams.set('utm_campaign', link.pathname.split('/').filter(Boolean).at(-1) || 'catalogo')
  link.searchParams.set('utm_content', angle)
  return link.href
}

interface Art {
  brand: string
  site: string
  product: string
  headline: string
  body: string
  cta: string
  image?: HTMLImageElement | null
  height: number
}

const ink = '#141419', paper = '#fffdf5', yellow = '#ffda19'
const palette = ['#00b3d9', '#ed1d74', yellow, ink]

function lines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const rows: string[] = []
  let current = ''
  for (const word of text.trim().split(/\s+/)) {
    if (ctx.measureText(word).width > width) return null
    const next = current ? current + ' ' + word : word
    if (ctx.measureText(next).width > width) {
      rows.push(current)
      current = word
    } else current = next
  }
  if (current) rows.push(current)
  return rows
}

export function drawAd(canvas: HTMLCanvasElement, art: Art) {
  const { height, image, headline, body, product, brand, cta, site } = art
  if (!heights.some(h => h === height)) throw Error('Formato inválido.')
  canvas.width = 1080
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas indisponível.')
  const tall = height === 1920
  const top = tall ? 242 : 58
  const bottom = height - (tall ? 284 : 52)
  const area = bottom - top
  function rect(x: number, y: number, w: number, h: number, color: string, r = 0) {
    ctx!.fillStyle = color
    ctx!.beginPath()
    ctx!.roundRect(x, y, w, h, r)
    ctx!.fill()
  }
  function copy(text: string, x: number, y: number, width: number, h: number, size: number,
    min: number, weight: number, color: string, center = false, line = 1.07) {
    for (let px = size; px >= min; px -= 2) {
      ctx!.font = weight + ' ' + px + 'px "Inter Variable", Inter, Arial, sans-serif'
      const rows = lines(ctx!, text, width)
      const step = Math.ceil(px * line)
      if (!rows || !rows.length || rows.length * step > h) continue
      ctx!.fillStyle = color
      ctx!.textAlign = center ? 'center' : 'left'
      ctx!.textBaseline = 'middle'
      const middle = y + h / 2
      rows.forEach((row, i) => ctx!.fillText(row, x, middle + (i - (rows.length - 1) / 2) * step))
      return
    }
    throw new Error('Encurte o texto para caber na arte.')
  }
  rect(0, 0, 1080, height, paper)
  const stripe = (y: number, h: number) => palette.forEach((color, i) => rect(270 * i, y, 270, h, color))
  stripe(0, tall ? 45 : 15)
  stripe(height - (tall ? 45 : 15), tall ? 45 : 15)
  palette.forEach((color, i) => rect(64 + (i % 2) * 31, top + 1 + Math.floor(i / 2) * 31, 29, 29, color, 15))
  copy(brand, 146, top, 862, 62, 36, 22, 800, ink)
  const headTop = top + 75
  const titleHeight = Math.floor(area * 0.28)
  copy(headline, 60, headTop, 960, titleHeight, tall ? 114 : 98, 48, 900, ink, false, 1.01)
  const band = headTop + titleHeight + 22
  const artHeight = bottom - band - 137
  rect(58, band, 964, artHeight, ink, 38)
  // As artes de campanha já contêm tipografia. Preserve todo o quadro.
  const stacked = artHeight > 590 && !!image
  const imageSize = stacked ? 910 : 446
  const imageLimit = stacked ? artHeight - 274 : artHeight - 42
  if (image && image.width && image.height) {
    const scale = Math.min(imageLimit / image.height, imageSize / image.width)
    const w = Math.round(image.width * scale)
    const h = Math.round(image.height * scale)
    const left = Math.round((stacked ? 540 : 307) - w / 2)
    const y = Math.round(band + (stacked ? 24 : (artHeight - h) / 2))
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(left, y, w, h, 19)
    ctx.clip()
    ctx.drawImage(image, left, y, w, h)
    ctx.restore()
  } else {
    ctx.save()
    ctx.translate(75 + imageSize / 2, band + artHeight / 2)
    ctx.globalCompositeOperation = 'screen'
    palette.slice(0, 3).forEach((color, i) => {
      ctx.rotate(Math.PI * 2 / 3)
      rect(-imageSize * .27, -imageSize * .46, imageSize * .54, imageSize * .54, color, imageSize / 2)
    })
    ctx.restore()
  }
  const x = stacked ? 96 : 562
  const start = stacked ? band + imageLimit + 32 : band + 25
  copy(product, x, start, 986 - x, 70, 40, 24, 800, yellow)
  copy(body, x, start + 79, 986 - x, band + artHeight - start - 110, tall ? 46 : 39, 26, 550, paper, false, 1.2)
  rect(58, bottom - 106, 550, 106, yellow, 53)
  copy(cta, 333, bottom - 100, 493, 94, 36, 24, 800, ink, true)
  copy(new URL(site).hostname, 639, bottom - 106, 390, 106, 32, 20, 650, ink)
}
