import { ArrowUpRight } from 'lucide-react'
import { dashboardUrl } from '../../lib/links.js'

function CTA() {
  return (
    <section className="cta-band">
      <div><p className="cta-kicker">Aapki dukaan. Aapka hisaab.</p><h2>Apna khata, ab WhatsApp pe.</h2></div>
      <a className="button button-light" href={dashboardUrl}>Open Dashboard <ArrowUpRight size={17} aria-hidden="true" /></a>
    </section>
  )
}

export default CTA
