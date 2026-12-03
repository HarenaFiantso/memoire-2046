import { useEffect, useRef } from 'react'
import { artworkById, huntComplete, huntCount, huntRooms, roomById, roomProgress } from '../data/index.js'
import { questById, quests as questList } from '../data/npcs.js'
import { objectiveOf } from '../data/objective.js'
import { speak } from '../lib/speech.js'
import { prefersReduced, questProgress, useStore } from '../state/store.js'
import { artworkActions, mainAction } from './actions.js'
import { input, player } from './playerState.js'
import Radar from './Radar.jsx'

const introHeard = new Set()
const PARVIS_COLOR = '#ffd24a'

export default function Hud() {
  // Everything the actions depend on: the HUD re-renders when what is within reach changes.
  const s = useStore()
  const { visited, passed, hunt, briefing, outside, openQuiz, openMenu, lastMenu } = s
  const room = roomById[s.currentRoomId]
  const near = !outside && s.nearArtworkId ? artworkById[s.nearArtworkId] : null
  const progress = roomProgress(room, visited)
  const done = !!passed[room.id]
  const started = Object.keys(passed).length > 0 || Object.keys(visited).length > 0
  const objective = outside
    ? {
        kind: 'parvis',
        text: started ? 'Flâner sur le parvis, ou retourner au musée' : 'Entrer dans le musée',
        detail: 'La grande porte est à l’est, sous l’enseigne',
      }
    : objectiveOf(room, visited, passed)
  const letters = huntCount(hunt.found)
  const chestReady = huntComplete(hunt.found) && !hunt.opened
  const clueFound = !!hunt.found[room.id]
  const active = questList.filter((q) => s.quests.started[q.id] && !s.quests.done[q.id])
  const main = mainAction(s)
  const extra = near ? artworkActions(s).slice(1) : []
  const view = s.settings.view
  const place = outside ? 'Parvis du musée' : `Salle ${room.number} · ${room.name}`
  const mainLabel =
    main && main.label === 'quiz'
      ? `${done ? 'Refaire' : 'Passer'} le quiz de ${room.host.name}`
      : near
        ? `Lire la fiche : ${near.title}`
        : main?.label

  // Mnémo introduces each room the first time it is entered (after the start screen).
  useEffect(() => {
    if (briefing || outside || introHeard.has(room.id)) return
    introHeard.add(room.id)
    speak(room.intro, `intro-${room.id}`)
  }, [room, briefing, outside])

  return (
    <div className="hud">
      <section className="hud-mission" style={{ '--c': outside ? PARVIS_COLOR : room.color }} aria-label="Objectif en cours">
        <p className="hud-kicker">{place}</p>
        <p className="hud-label">Objectif</p>
        <p className="hud-goal">{objective.text}</p>
        <p className="hud-detail">
          {objective.detail}
          {!outside && done && <> · {room.reward.icon} badge gagné</>}
        </p>
        {objective.kind === 'oeuvres' && (
          <span className="bar" aria-hidden="true" style={{ '--v': objective.ratio }}>
            <span />
          </span>
        )}
        {!outside && hunt.active && room.hunt && (
          <p className={clueFound ? 'hud-clue' : 'hud-clue hud-clue-open'}>
            <span aria-hidden="true">🗝️</span>{' '}
            {clueFound ? (
              <>
                Énigme résolue : lettre <strong>{room.hunt.letter}</strong> · {letters}/{huntRooms.length}
              </>
            ) : (
              <>
                <span className="sr-only">Énigme de la salle : </span>« {room.hunt.clue} »
              </>
            )}
          </p>
        )}
        {active.length > 0 && (
          <ul className="hud-quests" aria-label="Quêtes annexes en cours">
            {active.map((q) => {
              const p = questProgress(q.id, s.quests, s.mine)
              return (
                <li key={q.id}>
                  <span aria-hidden="true">{questById[q.id].reward.icon}</span> {q.title}{' '}
                  <strong>
                    {p.value.toLocaleString('fr-FR')}/{p.total.toLocaleString('fr-FR')}
                  </strong>
                </li>
              )
            })}
          </ul>
        )}
        {!outside && (progress.complete || done || chestReady) && (
          <div className="hud-actions">
            {(progress.complete || done) && (
              <button type="button" className={`btn${done ? '' : ' btn-primary'}`} onClick={() => openQuiz(room.id)}>
                {done ? 'Refaire le quiz' : 'Passer le quiz'}
              </button>
            )}
            {chestReady && (
              <button type="button" className="btn btn-primary" onClick={() => openMenu('chasse')}>
                <span aria-hidden="true">🗝️</span> Ouvrir le coffre
              </button>
            )}
          </div>
        )}
      </section>

      <div className="hud-top">
        <button
          type="button"
          className="btn hud-view"
          aria-pressed={view === 'rpg'}
          onClick={() => s.setSetting('view', view === 'rpg' ? 'fps' : 'rpg')}
        >
          <span aria-hidden="true">{view === 'rpg' ? '🧍' : '👁'}</span> Vue RPG <kbd className="only-pointer">V</kbd>
        </button>
        <button type="button" className="btn hud-menu" onClick={() => openMenu(lastMenu)}>
          <span aria-hidden="true">☰</span> Menu <kbd className="only-pointer">Échap</kbd>
        </button>
      </div>

      {!briefing && (
        <div key={outside ? 'parvis' : room.id} className="zone-title" style={{ '--c': outside ? PARVIS_COLOR : room.color }} aria-hidden="true">
          <span className="zone-num">{outside ? 'Extérieur' : `Salle ${room.number}`}</span>
          <span className="zone-name">{outside ? 'Le parvis' : room.name}</span>
          <span className="zone-period">{outside ? 'Coucher du soleil' : room.period}</span>
        </div>
      )}

      {main && (
        <div className="hud-near" role="group" aria-label={near ? `Actions sur l’œuvre ${near.title}` : 'Action proposée'}>
          <button type="button" className="btn btn-primary" onClick={main.run}>
            <kbd className="only-pointer">E</kbd> {mainLabel}
          </button>
          {extra.map((a) => (
            <button key={a.id} type="button" className="btn" onClick={a.run}>
              <kbd className="only-pointer">{a.key}</kbd> {a.label}
            </button>
          ))}
        </div>
      )}

      <p className="hud-hints only-pointer" aria-hidden="true">
        <span>
          <kbd>E</kbd> Agir
        </span>
        <span>
          <kbd>V</kbd> Vue
        </span>
        <span>
          <kbd>M</kbd> Carte
        </span>
        <span>
          <kbd>Échap</kbd> Menu
        </span>
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {place}. Objectif : {objective.text}. {main ? `À portée : ${mainLabel}. Touche E.` : ''}
        {extra.length ? ` Autres actions : ${extra.map((a) => `${a.label}, touche ${a.key}`).join(' ; ')}.` : ''}
        {hunt.active ? ` Chasse au trésor : ${letters} lettre${letters > 1 ? 's' : ''} sur ${huntRooms.length}.` : ''}
      </p>

      <Fade />
      <PhotoFlash />

      <Radar onOpen={() => openMenu('carte')} />
      <Joystick />
    </div>
  )
}

// ---------- Camera shutter: a very brief light flash (never with reduced motion) ----------
function PhotoFlash() {
  const count = useStore((s) => s.quests.photos.length)
  const el = useRef(null)
  const before = useRef(count)
  useEffect(() => {
    if (count > before.current && el.current && !prefersReduced()) {
      el.current.animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' })
    }
    before.current = count
  }, [count])
  return <div ref={el} className="hud-flash" aria-hidden="true" />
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
