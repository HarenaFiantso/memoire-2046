import { useEffect, useMemo } from 'react'
import { artworkSpeech, KEYS, splitSentences } from '../data/narration.js'
import { stop, useSpeech } from '../lib/speech.js'
import ListenButton from './ListenButton.jsx'
import Poster from './Poster.jsx'

// Shared by the 3D visit (in a modal) and the accessible visit (as a page).
// The sentence being read is highlighted, acting as the audio subtitle.
export default function ArtworkSheet({ artwork, room, Heading = 'h2', headingProps = {} }) {
  const sentences = useMemo(() => splitSentences(artwork.description), [artwork])
  // Narration starts with "Title, year.", so the description begins at sentence 1.
  const reading = useSpeech((s) => (s.speaking && s.key === artwork.id ? s.index - 1 : -2))
  useEffect(() => stop, [artwork.id])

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
