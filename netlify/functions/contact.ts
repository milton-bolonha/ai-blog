import handle from '../../crm/netlify/functions/contact.js'

export default handle
export const config = {
  path: '/receber/contato',
  method: 'POST',
  rateLimit: { windowSize: 60, windowLimit: 6, aggregateBy: ['ip', 'domain'], action: 'rate_limit' }
}
