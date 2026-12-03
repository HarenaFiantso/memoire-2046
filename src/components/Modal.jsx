import { useEffect, useRef } from 'react'

// Built on <dialog>: focus trap, Escape and focus return are handled by the browser.
export default function Modal({ onClose, labelledBy, children, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className={`modal${wide ? ' modal-wide' : ''}`}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose() // backdrop click
      }}
    >
      <div className="modal-inner">
        {children}
        <button type="button" className="btn btn-ghost modal-close" onClick={onClose}>
          Fermer <span aria-hidden="true">✕</span>
        </button>
      </div>
    </dialog>
  )
}
