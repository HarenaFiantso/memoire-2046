import { useEffect, useRef } from 'react'
import { pop } from '../lib/motion.js'
import { useStore } from '../state/store.js'

// Brief announcement (quest accepted, photo taken, frame straightened...), also read by screen readers.
export default function Toast() {
  const toast = useStore((s) => s.toast)
  const clearToast = useStore((s) => s.clearToast)
  const el = useRef(null)
  useEffect(() => {
    if (!toast) return
    pop(el.current)
    const id = setTimeout(() => clearToast(toast.id), 5000)
    return () => clearTimeout(id)
  }, [toast, clearToast])
  return (
    <div className="toast-zone" role="status" aria-live="polite">
      {toast && (
        <p ref={el} key={toast.id} className="toast">
          {toast.icon && <span aria-hidden="true">{toast.icon} </span>}
          {toast.text}
        </p>
      )}
    </div>
  )
}
