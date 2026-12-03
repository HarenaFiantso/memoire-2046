import { huntCount, huntRooms, rooms } from '../data/index.js'
import { useStore } from '../state/store.js'

export default function Header({ mode }) {
  const badges = useStore((s) => rooms.filter((r) => s.passed[r.id]).length)
  const setSettingsOpen = useStore((s) => s.setSettingsOpen)
  const huntActive = useStore((s) => s.hunt.active)
  const letters = useStore((s) => huntCount(s.hunt.found))
  return (
    <header className="topbar">
      <a href="#/" className="brand" aria-current={mode === 'accueil' ? 'page' : undefined}>
        <span aria-hidden="true">🌙</span> Mémoire 2046
      </a>
      <nav aria-label="Modes de visite" className="topnav">
        <a href="#/3d" aria-current={mode === '3d' ? 'page' : undefined}>
          Visite 3D
        </a>
        <a href="#/visite" aria-current={mode === 'visite' ? 'page' : undefined}>
          Visite accessible
        </a>
      </nav>
      <p className="topbar-badges">
        <span aria-hidden="true">🏅</span> {badges}/{rooms.length}
        <span className="sr-only"> badges gagnés</span>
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
