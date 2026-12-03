import { lazy } from 'react'
import Navbar from '../components/landing/Navbar.jsx'
import Hero from '../components/landing/Hero.jsx'
import DeferredSection from '../components/landing/DeferredSection.jsx'
import CTA from '../components/landing/CTA.jsx'
import Footer from '../components/landing/Footer.jsx'
import './landing.css'

const HowItWorks = lazy(() => import('../components/landing/HowItWorks.jsx'))
const Features = lazy(() => import('../components/landing/Features.jsx'))
const ChatDemo = lazy(() => import('../components/landing/ChatDemo.jsx'))
const Trust = lazy(() => import('../components/landing/Trust.jsx'))
const TechStack = lazy(() => import('../components/landing/TechStack.jsx'))
const FeedbackSection = lazy(() => import('../components/landing/FeedbackSection.jsx'))

const productFacts = [
  'Hindi / Hinglish / English',
  '100% local AI',
  'Every entry undoable',
]

function ProblemStrip() {
  return (
    <section className="problem-strip" aria-label="Made for busy shop owners">
      <p className="problem-line">
        Customers are waiting. Nobody wants to open an app and type.
      </p>
      <div className="fact-list">
        {productFacts.map((fact) => (
          <div className="fact-item" key={fact}>
            <span className="fact-mark" aria-hidden="true">✓</span>
            {fact}
          </div>
        ))}
      </div>
    </section>
  )
}

function Landing() {
  return (
    <div className="landing-page min-h-screen">
      <Navbar />
      <main>
        <Hero />
        <ProblemStrip />
        <DeferredSection id="how-it-works" minHeight={420} Component={HowItWorks} />
        <DeferredSection id="features" minHeight={560} Component={Features} />
        <DeferredSection minHeight={520} Component={ChatDemo} />
        <DeferredSection id="privacy" minHeight={480} Component={Trust} />
        <DeferredSection id="tech" minHeight={240} Component={TechStack} />
        <DeferredSection id="feedback" minHeight={460} Component={FeedbackSection} />
        <CTA />
      </main>
      <Footer />
    </div>
  )
}

export default Landing
