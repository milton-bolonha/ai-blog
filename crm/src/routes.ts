import type { View } from './ui.js'

// O Login só retoma telas conhecidas, sem parâmetros ou destinos externos.
export const tools = {
  'Centro de Inteligência': '/dashboard/inteligencia',
  'Anúncios': '/dashboard/ads',
  'Imagens para redes': '/dashboard/redes'
} as const
export const isTool = (view: View): view is keyof typeof tools => Object.hasOwn(tools, view)
export function dashboardRoute(pathname: string) {
  const path = pathname.replace(/\/$/, '')
  const article = /^\/dashboard\/redes\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path)
  const view = article ? 'Imagens para redes' : (Object.keys(tools) as Array<keyof typeof tools>)
    .find(key => tools[key] === path)
  return { view: view ?? ('Meu dia' as const), slug: article?.[1], path: view ? path : '/dashboard' }
}
