import { Suspense, useEffect, useRef, useState } from 'react'

export default function DeferredSection({ id, Component, minHeight = 320 }) {
  const sectionRef = useRef(null)
  const [isNearViewport, setIsNearViewport] = useState(false)

  useEffect(() => {
    const element = sectionRef.current
    if (!element) return undefined
    if (!('IntersectionObserver' in window)) {
      const frame = window.requestAnimationFrame(() => setIsNearViewport(true))
      return () => window.cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsNearViewport(true)
        observer.disconnect()
      }
    }, { rootMargin: '480px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div id={id} ref={sectionRef} className="landing-deferred-section" style={{ minHeight }}>
      {isNearViewport ? <Suspense fallback={<div aria-hidden="true" className="landing-deferred-placeholder" />}><Component /></Suspense> : <div aria-hidden="true" className="landing-deferred-placeholder" />}
    </div>
  )
}
