// A room hologram outside of 3D: the (muted) video or the photo, its written and spoken
// description, and its credit. Used by the 3D visit modal and the accessible visit.
import { asset } from '../data/index.js'
import { holoKey, holoSpeech } from '../data/holograms.js'
import { useReducedMotion } from '../state/store.js'
import ListenButton from './ListenButton.jsx'

export default function HoloPanel({ holo, headingProps = {}, level = 'h2', autoPlay = false }) {
  const reduced = useReducedMotion()
  const Heading = level
  const descId = `holo-desc-${holo.roomId}`
  const photo = holo.room.host.credit
  return (
    <div className="holo-panel">
      <p className="kicker">
        <span aria-hidden="true">📽️</span> Hologramme · salle {holo.room.number}
      </p>
      <Heading {...headingProps}>{holo.title}</Heading>
      <figure className="holo-frame" style={{ '--ratio': holo.aspect || 0.8 }}>
        {holo.video ? (
          <video
            src={asset(holo.video)}
            poster={asset(holo.poster)}
            controls
            loop
            muted
            playsInline
            preload="metadata"
            autoPlay={autoPlay && !reduced}
            aria-label={`Vidéo muette : ${holo.title}`}
            aria-describedby={descId}
          />
        ) : (
          <img src={asset(holo.image)} alt={holo.alt} />
        )}
      </figure>
      <p id={descId} className="holo-desc">
        {holo.description}
      </p>
      <p className="hint">
        {holo.video
          ? `Extrait muet de ${holo.seconds} secondes, en boucle. Le texte ci-dessus décrit tout ce qu'on y voit.`
          : 'Image fixe : aucune vidéo de synthèse n’est fabriquée.'}
      </p>
      <div className="actions">
        <ListenButton text={holoSpeech(holo)} id={holoKey(holo.roomId)} label="Écouter la description" />
      </div>
      {holo.credit ? (
        <p className="holo-credit">
          Vidéo : {holo.credit.author}, licence {holo.credit.license},{' '}
          <a href={holo.credit.source} target="_blank" rel="noreferrer">
            Wikimedia Commons<span className="sr-only"> (nouvel onglet)</span>
          </a>
          . Modifications : {holo.credit.changes}.
        </p>
      ) : (
        photo && (
          <p className="holo-credit">
            Photo : {photo.author || 'auteur inconnu'}, licence {photo.license},{' '}
            <a href={photo.source} target="_blank" rel="noreferrer">
              Wikimedia Commons<span className="sr-only"> (nouvel onglet)</span>
            </a>
            .
          </p>
        )
      )}
    </div>
  )
}
