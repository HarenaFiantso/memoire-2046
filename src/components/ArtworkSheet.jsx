import { useEffect, useMemo } from 'react'
import { huntComplete, huntCount, huntRooms } from '../data/index.js'
import { artworkSpeech, KEYS, splitSentences } from '../data/narration.js'
import { stop, useSpeech } from '../lib/speech.js'
import { useStore } from '../state/store.js'
import ListenButton from './ListenButton.jsx'
import Poster from './Poster.jsx'

// Shared by the 3D visit (in a modal) and the accessible visit (as a page).
// The sentence being read is highlighted, acting as the audio subtitle.
export default function ArtworkSheet({ artwork, room, Heading = 'h2', headingProps = {} }) {
  const sentences = useMemo(() => splitSentences(artwork.description), [artwork])
  // Narration starts with "Title, year.", so the description begins at sentence 1.
  const reading = useSpeech((s) => (s.speaking && s.key === artwork.id ? s.index - 1 : -2))
  useEffect(() => stop, [artwork.id])

  // Treasure hunt: is this the artwork the room riddle points to?
  const clue = room.hunt
  const huntState = useStore((s) => {
    if (!s.hunt.active || !clue) return null
    if (clue.answer === artwork.id) return s.hunt.found[room.id] ? 'found' : null
    return s.hunt.found[room.id] ? null : 'miss'
  })
  const letters = useStore((s) => huntCount(s.hunt.found))
  const allFound = useStore((s) => huntComplete(s.hunt.found))

  return (
    <article className="sheet" style={{ '--c': room.color }}>
      <Poster artwork={artwork} room={room} />
      <div className="sheet-body">
        <p className="sheet-meta">
          <span className="sheet-year">{artwork.year}</span>
          {artwork.kind === 'projection' && <span className="tag">Projection du futur</span>}
          <span>
            Salle {room.number} · {room.name}
          </span>
        </p>
        <Heading className="sheet-title" {...headingProps}>
          {artwork.title}
        </Heading>
        <div role="status" aria-live="polite">
          {huntState === 'found' && (
            <p className="hunt-banner">
              <span aria-hidden="true">🗝️</span> Énigme résolue ! Vous gagnez la lettre <strong>{clue.letter}</strong>.{' '}
              {letters} lettre{letters > 1 ? 's' : ''} sur {huntRooms.length}.
              {allFound && " Les huit lettres sont réunies : le coffre de la salle d'honneur peut s'ouvrir."}
            </p>
          )}
        </div>
        {huntState === 'miss' && (
          <p className="hunt-miss">
            <span aria-hidden="true">🗝️</span> Chasse au trésor : l'énigme de cette salle désigne une autre œuvre.
          </p>
        )}
        <p className="sheet-text">
          {sentences.map((s, i) => (
            <span key={i} className={i === reading ? 'is-reading' : undefined}>
              {s}{' '}
            </span>
          ))}
        </p>
        <ListenButton text={artworkSpeech(artwork)} id={KEYS.artwork(artwork.id)} />
        {artwork.credit && (
          <p className="credit">
            Photo : {artwork.credit.author || 'auteur inconnu'}, {artwork.credit.license},{' '}
            <a href={artwork.credit.source} target="_blank" rel="noreferrer">
              Wikimedia Commons<span className="sr-only"> (nouvel onglet)</span>
            </a>
          </p>
        )}
      </div>
    </article>
  )
}
