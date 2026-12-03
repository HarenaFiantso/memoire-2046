// GSAP card animations: staggered entrance, tilt under the pointer, tracking glare.
// All disabled when the user asks for reduced motion (site or system setting).
import gsap from 'gsap'
import { useEffect } from 'react'
import { useReducedMotion } from '../state/store.js'

const fine = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches

// Staggered entrance of the [data-card] elements inside scope.
export function useStagger(scope, deps = [], selector = '[data-card]') {
  const reduced = useReducedMotion()
  useEffect(() => {
    const root = scope.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      const items = root.querySelectorAll(selector)
      if (!items.length) return
      gsap.from(items, {
        y: 26,
        autoAlpha: 0,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.055,
        clearProps: 'transform,opacity,visibility',
      })
    }, root)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps])
}

// 3D tilt under the pointer + CSS variables --mx / --my (0 to 100%) for a glare.
export function useTilt(scope, deps = [], selector = '[data-card]', max = 7) {
  const reduced = useReducedMotion()
  useEffect(() => {
    const root = scope.current
    if (!root || reduced || !fine()) return
    const cleanups = []
    root.querySelectorAll(selector).forEach((el) => {
      gsap.set(el, { transformPerspective: 900, transformOrigin: 'center' })
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.35, ease: 'power2.out' })
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.35, ease: 'power2.out' })
      const lift = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power2.out' })
      const move = (e) => {
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width
        const py = (e.clientY - r.top) / r.height
        rx((0.5 - py) * max)
        ry((px - 0.5) * max)
        lift(-4)
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
      }
      const leave = () => {
        rx(0)
        ry(0)
        lift(0)
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      cleanups.push(() => {
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', leave)
        gsap.killTweensOf(el)
        gsap.set(el, { clearProps: 'transform' })
      })
    })
    return () => cleanups.forEach((fn) => fn())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps])
}

// Both at once: the common case for a card grid.
export function useCards(scope, deps = []) {
  useStagger(scope, deps)
  useTilt(scope, deps)
}

// Small bounce to signal a gain (badge, photo, mined coin).
export function pop(el) {
  if (!el || document.documentElement.dataset.motion === 'reduced') return
  gsap.fromTo(el, { scale: 1.18 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' })
}

// Counter that rolls up to its new value.
export function countTo(el, from, to, format = (n) => String(Math.round(n))) {
  if (!el) return
  if (document.documentElement.dataset.motion === 'reduced') {
    el.textContent = format(to)
    return
  }
  const o = { n: from }
  gsap.to(o, { n: to, duration: 0.6, ease: 'power2.out', onUpdate: () => (el.textContent = format(o.n)) })
}
