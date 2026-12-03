import { useEffect, useRef, useState } from 'react'
import {
  artworkById,
  huntComplete,
  huntCount,
  huntRooms,
  isUnlocked,
  ROOM,
  roomById,
  roomProgress,
  rooms,
} from '../data/index.js'
import { speak } from '../lib/speech.js'
import { prefersReduced, useStore } from '../state/store.js'
import { input, player, teleportTo } from './playerState.js'

const introHeard = new Set()

export default function Hud() {
  const currentRoomId = useStore((s) => s.currentRoomId)
  const nearArtworkId = useStore((s) => s.nearArtworkId)
  const nearHost = useStore((s) => s.nearHost)
  const visited = useStore((s) => s.visited)
  const passed = useStore((s) => s.passed)
  const openArtwork = useStore((s) => s.openArtwork)
  const openQuiz = useStore((s) => s.openQuiz)
  const room = roomById[currentRoomId]
  const near = nearArtworkId ? artworkById[nearArtworkId] : null
  const progress = roomProgress(room, visited)
  const done = !!passed[room.id]
  const [help, setHelp] = useState(true)
  const hunt = useStore((s) => s.hunt)
  const setHuntOpen = useStore((s) => s.setHuntOpen)
  const letters = huntCount(hunt.found)
  const chestReady = huntComplete(hunt.found) && !hunt.opened
  const clueFound = !!hunt.found[room.id]

  // Mnémo introduces each room the first time it is entered.
  useEffect(() => {
    if (introHeard.has(room.id)) return
    introHeard.add(room.id)
    speak(room.intro, `intro-${room.id}`)
  }, [room])

  return (
    <div className="hud">
      <div className="hud-top">
      <section className="hud-room" style={{ '--c': room.color }} aria-label="Salle en cours">
        <p className="hud-room-name">
          Salle {room.number} · {room.name}
        </p>
        <p>
          Œuvres vues : {progress.seen}/{progress.total}
          {done && <> · {room.reward.icon} badge gagné</>}
        </p>
        <button
          type="button"
          className={`btn${progress.complete && !done ? ' btn-primary' : ''}`}
          onClick={() => openQuiz(room.id)}
        >
          {done ? 'Refaire le quiz' : progress.complete ? 'Passer le quiz' : 'Quiz (visitez d’abord les œuvres)'}
        </button>
        <p className="hud-host">Gardien de la salle : {room.host.name}</p>
        {hunt.active && room.hunt && (
          <p className={clueFound ? 'hud-clue' : 'hud-clue hud-clue-open'}>
            <span aria-hidden="true">🗝️</span>{' '}
            {clueFound ? (
              <>
                Énigme résolue : lettre <strong>{room.hunt.letter}</strong>
              </>
            ) : (
              <>
                <span className="sr-only">Énigme de la salle : </span>« {room.hunt.clue} »
              </>
            )}
          </p>
        )}
        <button
          type="button"
          className={`btn${chestReady ? ' btn-primary' : hunt.active ? '' : ' btn-ghost'}`}
          onClick={() => setHuntOpen(true)}
        >
          <span aria-hidden="true">🗝️</span>{' '}
          {chestReady
            ? 'Ouvrir le coffre'
            : hunt.active
              ? `Chasse au trésor · ${letters}/${huntRooms.length}`
              : 'Chasse au trésor'}
        </button>
      </section>

      {help && (
        <section className="hud-help" aria-label="Commandes">
          <p className="only-pointer">
            <strong>Se déplacer :</strong> ZQSD ou flèches · <strong>Regarder :</strong> glisser la souris ·{' '}
            <strong>Ouvrir une œuvre :</strong> cliquer dessus ou touche E · <strong>Quiz :</strong> cliquer sur le
            portrait au centre de la salle
          </p>
          <p className="only-touch">
            <strong>Avancer :</strong> joystick · <strong>Regarder :</strong> glisser le doigt ·{' '}
            <strong>Œuvre ou quiz :</strong> toucher l'œuvre, ou le portrait au centre
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => setHelp(false)}>
            Compris
          </button>
        </section>
      )}
      </div>

      {near && (
        <button type="button" className="btn btn-primary hud-near" onClick={() => openArtwork(near.id)}>
          Voir l'œuvre : {near.title} <kbd>E</kbd>
        </button>
      )}
      {!near && nearHost && (
        <button type="button" className="btn btn-primary hud-near" onClick={() => openQuiz(room.id)}>
          {done ? 'Refaire' : 'Passer'} le quiz de {room.host.name} <kbd>E</kbd>
        </button>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        Salle {room.number}, {room.name}. {near ? `Œuvre à proximité : ${near.title}. Touche E pour l'ouvrir.` : ''}
        {!near && nearHost ? `Portrait de ${room.host.name}. Touche E pour le quiz.` : ''}
        {hunt.active ? ` Chasse au trésor : ${letters} lettre${letters > 1 ? 's' : ''} sur ${huntRooms.length}.` : ''}
      </p>

      <Fade />

      <MiniMap currentRoomId={currentRoomId} passed={passed} />
      <Joystick />
    </div>
  )
}

// ---------- Brief fade to black on teleport ----------
function Fade() {
  const el = useRef(null)
  useEffect(() => {
    let raf
    const tick = () => {
      if (el.current) {
        const age = performance.now() - (player.flash || -1e6)
        el.current.style.opacity = prefersReduced() ? 0 : Math.max(0, 1 - age / 450)
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])
  return <div ref={el} className="hud-fade" aria-hidden="true" />
}

// ---------- Museum map: live position + teleport ----------
const COLS = Math.max(...rooms.map((r) => r.grid[0])) + 1
const ROWS = Math.max(...rooms.map((r) => r.grid[1])) + 1

function MiniMap({ currentRoomId, passed }) {
  const dot = useRef(null)
  useEffect(() => {
    let raf
    const tick = () => {
      if (dot.current) {
        const left = ((player.x + ROOM / 2) / (COLS * ROOM)) * 100
        const top = ((player.z + ROOM / 2) / (ROWS * ROOM)) * 100
        dot.current.style.left = `${left}%`
        dot.current.style.top = `${top}%`
        dot.current.style.transform = `translate(-50%, -50%) rotate(${-player.yaw}rad)`
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <nav className="minimap" aria-label="Plan du musée : choisir une salle débloquée pour s'y téléporter">
      <div className="minimap-grid" style={{ '--cols': COLS, '--rows': ROWS }}>
        {rooms.map((r) => {
          const open = isUnlocked(r, passed)
          const here = r.id === currentRoomId
          return (
            <button
              key={r.id}
              type="button"
              className="minimap-room"
              style={{ gridColumn: r.grid[0] + 1, gridRow: r.grid[1] + 1, '--c': r.color }}
              disabled={!open}
              aria-current={here ? 'location' : undefined}
              aria-label={`Salle ${r.number}, ${r.name}${open ? '' : ', verrouillée'}${here ? ', vous êtes ici' : ''}`}
              title={`Salle ${r.number} · ${r.name}`}
              onClick={() => teleportTo(r)}
            >
              {open ? r.number : '🔒'}
            </button>
          )
        })}
        <span ref={dot} className="minimap-dot" aria-hidden="true" />
      </div>
    </nav>
  )
}

// ---------- Touch joystick (shown on touch screens only, via CSS) ----------
function Joystick() {
  const base = useRef(null)
  const knob = useRef(null)
  const set = (x, y) => {
    input.joyX = x
    input.joyY = y
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`
  }
  const move = (e) => {
    const r = base.current.getBoundingClientRect()
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    const len = Math.hypot(x, y)
    if (len > 1) {
      x /= len
      y /= len
    }
    set(x, y)
  }
  useEffect(() => () => set(0, 0), [])
  return (
    <div
      ref={base}
      className="joystick"
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
      }}
      onPointerUp={() => set(0, 0)}
      onPointerCancel={() => set(0, 0)}
    >
      <span ref={knob} className="joystick-knob" />
    </div>
  )
}
