import { artworkById, hunt, huntComplete, huntCount, huntRooms, isUnlocked } from '../data/index.js'
import { KEYS } from '../data/narration.js'
import { speak, stop } from '../lib/speech.js'
import { useStore } from '../state/store.js'
import ListenButton from './ListenButton.jsx'

// Letters of the secret word, one per room.
export function HuntLetters({ found }) {
  return (
    <ol className="hunt-letters" aria-label="Lettres du mot secret">
      {huntRooms.map((r) => (
        <li key={r.id} className={found[r.id] ? 'is-found' : undefined} style={{ '--c': r.color }}>
          <span aria-hidden="true">{found[r.id] ? r.hunt.letter : '?'}</span>
          <span className="sr-only">
            Salle {r.number} : {found[r.id] ? `lettre ${r.hunt.letter}` : 'lettre à trouver'}
          </span>
        </li>
      ))}
    </ol>
  )
}

// Shared by the accessible visit (as a page) and the 3D visit (in a modal).
// renderGo(room) lets each mode offer a way to reach a room.
export default function HuntPanel({ Heading = 'h2', headingProps = {}, Sub = 'h3', renderGo }) {
  const state = useStore((s) => s.hunt)
  const passed = useStore((s) => s.passed)
  const setHuntActive = useStore((s) => s.setHuntActive)
  const openChest = useStore((s) => s.openChest)
  const resetHunt = useStore((s) => s.resetHunt)
  const total = huntRooms.length
  const count = huntCount(state.found)
  const complete = huntComplete(state.found)

  return (
    <div className="hunt">
      <Heading className="hunt-title" {...headingProps}>
        Chasse au trésor
      </Heading>
      <p className="lead">{hunt.intro}</p>
      <div className="actions">
        <ListenButton text={hunt.intro} id={KEYS.huntIntro} label="Écouter la règle" />
        {!state.active && (
          <button type="button" className="btn btn-primary" onClick={() => setHuntActive(true)}>
            {count > 0 ? 'Reprendre la chasse' : 'Commencer la chasse'}
          </button>
        )}
      </div>
      {!state.active && (
        <p className="hint">
          La chasse se joue pendant la visite, en 3D comme en visite accessible. Tant qu'elle n'est pas commencée,
          ouvrir une œuvre ne donne pas de lettre.
        </p>
      )}

      {state.active && (
        <>
          <Sub>Le mot secret</Sub>
          <HuntLetters found={state.found} />
          <div role="status" aria-live="polite">
            <p>
              {count} lettre{count > 1 ? 's' : ''} sur {total}.
              {!complete && " Le coffre de la salle d'honneur s'ouvrira quand elles seront toutes réunies."}
            </p>
            {complete && !state.opened && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  openChest()
                  speak(hunt.treasure, KEYS.treasure)
                }}
              >
                <span aria-hidden="true">🗝️</span> Ouvrir le coffre
              </button>
            )}
            {state.opened && (
              <div className="passed">
                <p className="passed-kicker">
                  <span aria-hidden="true">🗝️</span> Badge : {hunt.badge}
                </p>
                <p className="passed-title grad-text">Trésor trouvé</p>
                <p>{hunt.treasure}</p>
                <ListenButton text={hunt.treasure} id={KEYS.treasure} label="Écouter Mnémo" />
              </div>
            )}
          </div>

          <Sub>Les énigmes</Sub>
          <ol className="hunt-clues">
            {huntRooms.map((room) => {
              const open = isUnlocked(room, passed)
              const found = !!state.found[room.id]
              return (
                <li key={room.id} style={{ '--c': room.color }} className={found ? 'is-found' : undefined}>
                  <p className="hunt-room">
                    Salle {room.number} · {room.name}
                  </p>
                  {!open ? (
                    <p className="hint">
                      Salle verrouillée : réussissez d'abord le quiz de la salle {room.number - 1}.
                    </p>
                  ) : (
                    <>
                      <p className="hunt-clue">« {room.hunt.clue} »</p>
                      {found ? (
                        <p className="hunt-found">
                          <span aria-hidden="true">✔</span> Résolue : {artworkById[room.hunt.answer].title}. Lettre{' '}
                          <strong>{room.hunt.letter}</strong>.
                        </p>
                      ) : (
                        <div className="actions">
                          <ListenButton text={room.hunt.clue} id={KEYS.clue(room.id)} label="Écouter l'énigme" />
                          {renderGo?.(room)}
                        </div>
                      )}
                    </>
                  )}
                </li>
              )
            })}
          </ol>

          <div className="actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                stop()
                setHuntActive(false)
              }}
            >
              Mettre la chasse en pause
            </button>
            {count > 0 && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  stop()
                  resetHunt()
                }}
              >
                Recommencer la chasse
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
