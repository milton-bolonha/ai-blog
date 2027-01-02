import { readFileSync } from 'node:fs'

const { brandName } = JSON.parse(
  readFileSync(new URL('../content/settings/business.json', import.meta.url), 'utf8')
)
const title = brandName.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// O navegador não recebe as variáveis privadas do operador.
export default {
  base: '/_crm/',
  envDir: false,
  plugins: [
    {
      name: 'crm-title',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html.replace('<title>CRM</title>', () => '<title>CRM · ' + title + '</title>')
        }
      }
    }
  ]
}
