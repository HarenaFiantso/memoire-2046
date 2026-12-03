import { huntCount, huntRooms, rooms } from '../data/index.js'
import { useStore } from '../state/store.js'

export default function Header({ mode }) {
  const passed = useStore((s) => s.passed)
  const badges = rooms.filter((r) => passed[r.id]).length
  const setSettingsOpen = useStore((s) => s.setSettingsOpen)
  const huntActive = useStore((s) => s.hunt.active)
  const letters = useStore((s) => huntCount(s.hunt.found))
  return (
    <header className="topbar">
      <a href="#/" className="brand" aria-current={mode === 'accueil' ? 'page' : undefined}>
        Mémoire <span>2046</span>
      </a>
      <nav aria-label="Modes de visite" className="topnav">
        <a href="#/3d" aria-current={mode === '3d' ? 'page' : undefined}>
          Visite 3D
        </a>
        <a href="#/visite" aria-current={mode === 'visite' ? 'page' : undefined}>
          Visite accessible
        </a>
        <a href="#/quetes" aria-current={mode === 'quetes' ? 'page' : undefined}>
          Quêtes
        </a>
      </nav>
      <p className="topbar-badges">
        <span className="pips" aria-hidden="true">
          {rooms.map((r) => (
            <span key={r.id} className={`pip${passed[r.id] ? ' is-on' : ''}`} style={{ '--c': r.color }} />
          ))}
        </span>
        <span aria-hidden="true">
          {badges}/{rooms.length}
        </span>
        <span className="sr-only">
          {badges} badge{badges > 1 ? 's' : ''} sur {rooms.length}
        </span>
      </p>
      {huntActive && (
        <a className="topbar-hunt" href="#/chasse" aria-current={mode === 'chasse' ? 'page' : undefined}>
          <span aria-hidden="true">🗝️</span> {letters}/{huntRooms.length}
          <span className="sr-only"> lettres trouvées, chasse au trésor</span>
        </a>
      )}
      <button type="button" className="btn btn-ghost" onClick={() => setSettingsOpen(true)}>
        <span aria-hidden="true">⚙️</span> <span className="topbar-label">Réglages</span>
      </button>
    </header>
  )
}
