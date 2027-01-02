import type { GetServerSideProps } from 'next'

// Apenas a cópia em .build/cmyk-dev/landing-page recebe esta página.
export const getServerSideProps: GetServerSideProps = async ({ req, res, params }) => {
  const parts = params?.parts ?? []
  if (process.env.NODE_ENV !== 'development' || !Array.isArray(parts) ||
      parts.length > 2 || parts.some(item => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item))) return { notFound: true }

  // O serviço privado usa Node e esbuild fora do grafo de módulos do Next.
  const load = process.getBuiltinModule('module').createRequire(process.cwd() + '/package.json')
  const entry = load.resolve('../../../crm/inteligencia/atalhos.cjs')
  const server = load.resolve('../../../crm/inteligencia/servidor.cjs')
  // O Next não observa o editor, que fica fora do workspace da landing.
  // Recrie a prévia ao reabrir o atalho depois de uma alteração nas fontes.
  const fs = process.getBuiltinModule('fs')
  const path = process.getBuiltinModule('path')
  const revision = Math.max(...[path.dirname(entry), path.resolve(path.dirname(entry), '../src')]
    .flatMap(dir => fs.readdirSync(dir, { withFileTypes: true })
      .filter(file => file.isFile() && /\.(?:css|tsx?|cjs)$/.test(file.name))
      .map(file => fs.statSync(path.join(dir, file.name)).mtimeMs)))
  const cached = load.cache[entry]?.exports
  if (cached && cached.revision !== revision) {
    await cached.closePreview?.()
    delete load.cache[entry]
    delete load.cache[server]
  }
  const dashboard = load(entry)
  dashboard.revision = revision
  return dashboard.openLocalDashboard(req, res, ['/dashboard', ...parts].join('/'))
}

export default function AtalhoLocal() {
  return null
}
