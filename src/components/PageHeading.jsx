import { useEffect, useRef } from 'react'

let firstLoad = true

// Updates the tab title and takes focus on every page change,
// so screen readers announce the new page.
export default function PageHeading({ children, title, className }) {
  const ref = useRef(null)
  useEffect(() => {
    document.title = `${title} · Mémoire 2046`
    if (!firstLoad) {
      ref.current?.focus()
      window.scrollTo(0, 0)
    }
    firstLoad = false
  }, [title])
  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {children || title}
    </h1>
  )
}
