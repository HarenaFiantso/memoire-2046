// RPG-style dialogue: portrait, name, a line typed out while spoken
// with the character's own voice, then the possible answers.
import { useEffect, useRef, useState } from 'react'
import NpcFace from '../components/NpcFace.jsx'
import { npcKey, questById } from '../data/npcs.js'
import { speakAs, stop } from '../lib/speech.js'
import { useReducedMotion, useStore } from '../state/store.js'

export default function Dialogue({ npc }) {
  const started = useStore((s) => !!npc.quest && !!s.quests.started[npc.quest])
  const done = useStore((s) => !!npc.quest && !!s.quests.done[npc.quest])
  const startQuest = useStore((s) => s.startQuest)
  const setMining = useStore((s) => s.setMining)
  const closeTalk = useStore((s) => s.closeTalk)
  const reduced = useReducedMotion()
  const ref = useRef(null)
  const choices = useRef(null)
  const quest = npc.quest ? questById[npc.quest] : null

  // Current line: the greeting depends on quest progress.
  const [line, setLine] = useState(() => (done ? 'done' : started ? 'progress' : 'hello'))
  const topic = npc.topics.find((t) => t.id === line)
  const text = topic ? topic.a : npc[line]
  const [typed, setTyped] = useState(0) // characters typed so far
  const shown = reduced ? text.length : Math.min(typed, text.length)
  const setShown = setTyped
  const say = (id) => {
    setTyped(0)
    setLine(id)
  }

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  // On each line: the character's voice, and the typed-out text.
  useEffect(() => {
    speakAs(npc, text, npcKey(npc.id, line))
    if (reduced) return
    const id = setInterval(() => setTyped((n) => (n >= text.length ? (clearInterval(id), n) : n + 2)), 28)
    return () => clearInterval(id)
  }, [npc, line, text, reduced])

  // If the button just activated is gone, focus returns to the first choice.
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement) || document.activeElement === ref.current) {
      choices.current?.querySelector('button')?.focus()
    }
  }, [line, started])

  const close = () => ref.current?.close()
  const typing = shown < text.length

  return (
    <dialog
      ref={ref}
      className="talk"
      aria-labelledby="talk-nom"
      onClose={() => {
        stop()
        closeTalk()
      }}
    >
      <div className="talk-inner">
        <div className="talk-who">
          <NpcFace look={npc.look} size={84} />
          <div>
            <h2 id="talk-nom" className="talk-name">
              {npc.name}
            </h2>
            <p className="talk-role">{npc.role}</p>
          </div>
        </div>
        <div className="talk-body">
          {topic && <p className="talk-q">{topic.q}</p>}
          {/* full text for screen readers, typed-out version for the eyes */}
          <p className="sr-only" role="status" aria-live="polite">
            {npc.name} : {text}
          </p>
          <p className="talk-text" aria-hidden="true" onClick={() => setShown(text.length)}>
            {text.slice(0, shown)}
            <span className="talk-rest">{text.slice(shown)}</span>
          </p>
          <ul ref={choices} className="talk-choices" aria-label="Vos réponses">
            {typing && (
              <li>
                <button type="button" className="btn" onClick={() => setShown(text.length)}>
                  Afficher tout le texte
                </button>
              </li>
            )}
            {quest && !started && (
              <li>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    startQuest(quest.id)
                    say('progress')
                  }}
                >
                  <span aria-hidden="true">{quest.reward.icon}</span> Accepter la quête : {quest.title}
                </button>
              </li>
            )}
            {quest?.id === 'mine' && started && (
              <li>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    stop()
                    close()
                    setMining(true)
                  }}
                >
                  <span aria-hidden="true">⛏️</span> Ouvrir la ferme de minage
                </button>
              </li>
            )}
            {npc.topics
              .filter((t) => t.id !== line)
              .map((t) => (
                <li key={t.id}>
                  <button type="button" className="btn" onClick={() => say(t.id)}>
                    {t.q}
                  </button>
                </li>
              ))}
            <li>
              <button type="button" className="btn btn-ghost" onClick={close}>
                Au revoir <kbd className="only-pointer">Échap</kbd>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </dialog>
  )
}
