// A full-screen <dialog> with tabs (left and right arrows switch between them).
import { useEffect, useRef } from 'react'
import HuntPanel from '../components/HuntPanel.jsx'
import QuestsPanel from '../components/QuestsPanel.jsx'
import { SettingsForm } from '../components/Settings.jsx'
import { artworks, huntCount, huntRooms, isUnlocked, ROOM, roomById, roomProgress, rooms, SHAPE_NAMES, shapeOf } from '../data/index.js'
import { quests } from '../data/npcs.js'
import { useStagger } from '../lib/motion.js'
import { stop } from '../lib/speech.js'
import { useStore } from '../state/store.js'
import { player, teleportTo, teleportToParvis } from './playerState.js'

const TABS = [
  { id: 'carte', label: 'Carte' },
  { id: 'progression', label: 'Progression' },
  { id: 'quetes', label: 'Quêtes' },
  { id: 'chasse', label: 'Chasse' },
  { id: 'commandes', label: 'Commandes' },
  { id: 'reglages', label: 'Réglages' },
]
const COLS = Math.max(...rooms.map((r) => r.grid[0])) + 1
const ROWS = Math.max(...rooms.map((r) => r.grid[1])) + 1

export default function PauseMenu() {
  const ref = useRef(null)
  const tabs = useRef(null)
  const tab = useStore((s) => s.menu)
  const openMenu = useStore((s) => s.openMenu)
  const closeMenu = useStore((s) => s.closeMenu)
  const room = useStore((s) => roomById[s.currentRoomId])
  const visited = useStore((s) => s.visited)
  const passed = useStore((s) => s.passed)
  const hunt = useStore((s) => s.hunt)
  const outside = useStore((s) => s.outside)
  const setMining = useStore((s) => s.setMining)
  const questsDone = useStore((s) => quests.filter((q) => s.quests.done[q.id]).length)
  const seen = artworks.filter((a) => visited[a.id]).length
  const badges = rooms.filter((r) => passed[r.id]).length

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    tabs.current?.querySelector('[aria-selected="true"]')?.focus()
  }, [])

  const close = () => ref.current?.close()
  const go = (r) => {
    stop()
    close()
    if (r) teleportTo(r)
    else teleportToParvis()
  }
  const onKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab)
    let n = -1
    if (e.key === 'ArrowRight') n = (i + 1) % TABS.length
    else if (e.key === 'ArrowLeft') n = (i - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') n = 0
    else if (e.key === 'End') n = TABS.length - 1
    if (n < 0) return
    e.preventDefault()
    openMenu(TABS[n].id)
    tabs.current?.querySelector(`#onglet-${TABS[n].id}`)?.focus()
  }

  return (
    <dialog
      ref={ref}
      className="pause"
      aria-labelledby="pause-titre"
      onClose={() => {
        stop()
        closeMenu()
      }}
    >
      <div className="pause-inner">
        <header className="pause-head">
          <h2 id="pause-titre" className="pause-title">
            Pause
          </h2>
          <p className="pause-where" style={{ '--c': outside ? '#ffd24a' : room.color }}>
            {outside ? (
              <>
                Extérieur · <strong>Le parvis</strong>
              </>
            ) : (
              <>
                Salle {room.number} · <strong>{room.name}</strong>
              </>
            )}
          </p>
          <button type="button" className="btn btn-primary" onClick={close}>
            Reprendre <kbd className="only-pointer">Échap</kbd>
          </button>
        </header>

        <div ref={tabs} role="tablist" aria-label="Rubriques du menu" className="pause-tabs" onKeyDown={onKey}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`onglet-${t.id}`}
              className="pause-tab"
              aria-selected={t.id === tab}
              aria-controls={`panneau-${t.id}`}
              tabIndex={t.id === tab ? 0 : -1}
              onClick={() => openMenu(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panneau-${tab}`} aria-labelledby={`onglet-${tab}`} tabIndex={0} className="pause-panel">
          {tab === 'carte' && <MapTab passed={passed} visited={visited} currentId={outside ? null : room.id} onGo={go} />}
          {tab === 'quetes' && (
            <>
              <h3>Quêtes annexes</h3>
              <p className="hint">
                Quatre personnages vous attendent : deux sur le parvis, deux dans la salle 1. Parlez-leur avec la touche E.
              </p>
              <QuestsPanel
                mode="3d"
                Sub="h4"
                onMine={() => {
                  stop()
                  close()
                  setMining(true)
                }}
              />
            </>
          )}
          {tab === 'progression' && <ProgressTab passed={passed} visited={visited} />}
          {tab === 'chasse' && (
            <HuntPanel
              Heading="h3"
              Sub="h4"
              renderGo={(r) =>
                isUnlocked(r, passed) ? (
                  <button type="button" className="btn" onClick={() => go(r)}>
                    Aller à la salle {r.number}
                  </button>
                ) : null
              }
            />
          )}
          {tab === 'commandes' && <ControlsTab />}
          {tab === 'reglages' && (
            <>
              <h3>Réglages d'accessibilité</h3>
              <SettingsForm Sub="h4" />
            </>
          )}
        </div>

        <footer className="pause-foot">
          <p>
            <span className="stat-label">Œuvres vues</span>
            <span className="stat-value">
              {seen}/{artworks.length}
            </span>
          </p>
          <p>
            <span className="stat-label">Badges</span>
            <span className="stat-value">
              {badges}/{rooms.length}
            </span>
          </p>
          <p>
            <span className="stat-label">Quêtes</span>
            <span className="stat-value">
              {questsDone}/{quests.length}
            </span>
          </p>
          {hunt.active && (
            <p>
              <span className="stat-label">Lettres</span>
              <span className="stat-value">
                {huntCount(hunt.found)}/{huntRooms.length}
              </span>
            </p>
          )}
          <a className="btn" href={`#/visite/${room.id}`}>
            Cette salle en visite accessible
          </a>
          <a className="btn btn-ghost" href="#/">
            Quitter vers l'accueil
          </a>
        </footer>
      </div>
    </dialog>
  )
}

// ---------- Map: the museum plan, to teleport ----------
function MapTab({ passed, visited, currentId, onGo }) {
  // The visitor does not move while paused: the position is read once.
  const left = ((player.x + ROOM / 2) / (COLS * ROOM)) * 100
  const top = ((player.z + ROOM / 2) / (ROWS * ROOM)) * 100
  // Map tiles stagger in (GSAP), unless motion is reduced.
  const scope = useRef(null)
  useStagger(scope)
  return (
    <>
      <h3>Carte du musée</h3>
      <p className="hint">
        Choisissez le parvis ou une salle ouverte pour vous y téléporter. Dans le musée, la flèche blanche, c'est vous.
      </p>
      <div className="bigmap-wrap" ref={scope}>
        <button
          type="button"
          data-card
          className="bigmap-room bigmap-parvis"
          style={{ '--c': '#ffd24a' }}
          aria-current={currentId ? undefined : 'location'}
          onClick={() => onGo(null)}
        >
          <span className="bigmap-num" aria-hidden="true">
            ☼
          </span>
          <span className="bigmap-name">Le parvis</span>
          <span className="bigmap-status">
            Extérieur · 3 personnages{!currentId && <span className="sr-only">, vous êtes ici</span>}
          </span>
        </button>
        <div className="bigmap" style={{ '--cols': COLS, '--rows': ROWS }}>
        {rooms.map((r) => {
          const open = isUnlocked(r, passed)
          const here = r.id === currentId
          const p = roomProgress(r, visited)
          const status = !open ? 'Verrouillée' : passed[r.id] ? 'Quiz réussi' : `${p.seen}/${p.total} œuvres`
          const shape = SHAPE_NAMES[shapeOf(r)]
          return (
            <button
              key={r.id}
              type="button"
              data-card
              className="bigmap-room"
              style={{ gridColumn: r.grid[0] + 1, gridRow: r.grid[1] + 1, '--c': r.color }}
              disabled={!open}
              aria-current={here ? 'location' : undefined}
              onClick={() => onGo(r)}
            >
              <span className="bigmap-num">
                <span className="sr-only">Salle </span>
                {r.number}
                {!open && <span aria-hidden="true"> 🔒</span>}
                {passed[r.id] && <span aria-hidden="true"> {r.reward.icon}</span>}
              </span>
              <span className="bigmap-name">{r.name}</span>
              <span className="bigmap-status">
                {status}
                <span className="sr-only">, salle à {shape}</span>
                {here && <span className="sr-only">, vous êtes ici</span>}
              </span>
            </button>
          )
        })}
          {currentId && (
            <span
              className="map-dot"
              aria-hidden="true"
              style={{ left: `${left}%`, top: `${top}%`, transform: `translate(-50%, -50%) rotate(${-player.yaw}rad)` }}
            />
          )}
        </div>
      </div>
      <ul className="legend">
        <li>
          <span className="legend-key legend-open" aria-hidden="true" /> Salle ouverte
        </li>
        <li>
          <span className="legend-key legend-locked" aria-hidden="true" /> Salle verrouillée : réussir le quiz d'avant
        </li>
      </ul>
    </>
  )
}

// ---------- Progress: one row per room ----------
function ProgressTab({ passed, visited }) {
  return (
    <>
      <h3>Progression</h3>
      <ul className="prog-list">
        {rooms.map((r) => {
          const open = isUnlocked(r, passed)
          const p = roomProgress(r, visited)
          return (
            <li key={r.id} style={{ '--c': r.color }} className={open ? undefined : 'is-locked'}>
              <span className="prog-num" aria-hidden="true">
                {r.number}
              </span>
              <p className="prog-name">
                <span className="sr-only">Salle {r.number} · </span>
                {r.name}
              </p>
              <p className="prog-status">
                {!open
                  ? 'Verrouillée'
                  : `${p.seen} œuvre${p.seen > 1 ? 's' : ''} sur ${p.total} · ${
                      passed[r.id] ? `badge « ${r.reward.badge} »` : 'quiz à réussir'
                    }`}
                {passed[r.id] && <span aria-hidden="true"> {r.reward.icon}</span>}
              </p>
              <span className="bar" aria-hidden="true" style={{ '--v': open ? p.seen / p.total : 0 }}>
                <span />
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

// ---------- Controls ----------
function ControlsTab() {
  return (
    <>
      <h3>Commandes</h3>
      <dl className="controls">
        <dt>
          <kbd>Z</kbd>
          <kbd>Q</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd> ou <kbd>↑</kbd>
          <kbd>↓</kbd>
        </dt>
        <dd>Avancer, reculer, pas de côté</dd>
        <dt>
          <kbd>←</kbd>
          <kbd>→</kbd> ou la souris
        </dt>
        <dd>Tourner la tête : flèches, ou glisser la souris sur la vue</dd>
        <dt>
          <kbd>E</kbd>
        </dt>
        <dd>Agir : parler à un personnage, ouvrir l'œuvre proche, le quiz, allumer une lanterne</dd>
        <dt>
          <kbd>L</kbd>
          <kbd>F</kbd>
          <kbd>R</kbd>
        </dt>
        <dd>Devant un tableau : l'écouter, le photographier, redresser son cadre s'il penche</dd>
        <dt>
          <kbd>V</kbd>
        </dt>
        <dd>Changer de vue : RPG (caméra derrière le personnage) ou première personne</dd>
        <dt>
          <kbd>M</kbd>
        </dt>
        <dd>Ouvrir la carte</dd>
        <dt>
          <kbd>Échap</kbd> ou <kbd>P</kbd>
        </dt>
        <dd>Ouvrir ou fermer ce menu</dd>
        <dt>
          <kbd>Tab</kbd>
        </dt>
        <dd>Passer d'un bouton à l'autre : objectif, radar, menu</dd>
        <dt>Écran tactile</dt>
        <dd>Joystick pour avancer, glisser le doigt pour regarder, toucher un personnage, une œuvre ou le radar</dd>
      </dl>
    </>
  )
}
