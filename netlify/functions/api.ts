import handle from '../../crm/netlify/functions/api.js'

export default handle
export const config = {
  path: '/api/*',
  rateLimit: { windowSize: 60, windowLimit: 120, aggregateBy: ['ip', 'domain'], action: 'rate_limit' }
}
