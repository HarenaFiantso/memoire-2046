// The same visit as the 3D one, as plain HTML pages.
import { useEffect, useRef } from 'react'
import ArtworkSheet from '../components/ArtworkSheet.jsx'
import HoloPanel from '../components/HoloPanel.jsx'
import ListenButton from '../components/ListenButton.jsx'
import PageHeading from '../components/PageHeading.jsx'
import Poster from '../components/Poster.jsx'
import Quiz from '../components/Quiz.jsx'
import { asset, holoByRoom, huntCount, huntRooms, isUnlocked, nextRoom, roomById, roomProgress, rooms } from '../data/index.js'
import { KEYS } from '../data/narration.js'
import { useStagger, useTilt } from '../lib/motion.js'
import { useStore } from '../state/store.js'

export default function Visit2D({ parts }) {
  const [roomId, sub] = parts
  const passed = useStore((s) => s.passed)
  const room = roomById[roomId]

  if (!roomId) return <RoomList />
  if (!room) return <NotFound />
  if (!isUnlocked(room, passed)) return <Locked room={room} />
  if (!sub) return <RoomPage room={room} />
  if (sub === 'quiz') return <QuizPage room={room} />
  const artwork = room.artworks.find((a) => a.id === sub)
  return artwork ? <ArtworkPage room={room} artwork={artwork} /> : <NotFound />
}

function Crumbs({ room, last }) {
  return (
    <nav aria-label="Fil d'Ariane" className="crumbs">
      <ol>
        <li>
          <a href="#/visite">Plan du musée</a>
        </li>
        {room && (
          <li>{last ? <a href={`#/visite/${room.id}`}>Salle {room.number}</a> : <span aria-current="page">Salle {room.number}</span>}</li>
        )}
        {last && (
          <li>
            <span aria-current="page">{last}</span>
          </li>
        )}
      </ol>
    </nav>
  )
}

function RoomList() {
  const passed = useStore((s) => s.passed)
  const visited = useStore((s) => s.visited)
  const done = rooms.every((r) => passed[r.id])
  // Cards: staggered entrance for all, tilt only for the ones that can be opened.
  const gridRef = useRef(null)
  useStagger(gridRef)
  useTilt(gridRef, [], 'a[data-card]')
  return (
    <div className="page">
      <PageHeading title="Plan du musée" />
      <p className="lead">
        Huit salles à parcourir dans l'ordre. Dans chaque salle : visitez les œuvres, puis réussissez le quiz pour ouvrir
        la suivante.
      </p>
      {done && (
        <div className="passed">
          <p className="passed-kicker">Les huit salles</p>
          <p className="passed-title grad-text">Musée terminé</p>
          <p>Tous vos souvenirs du futur sont fixés.</p>
        </div>
      )}
      <ol className="room-list" ref={gridRef}>
        {rooms.map((room) => {
          const open = isUnlocked(room, passed)
          const p = roomProgress(room, visited)
          const status = passed[room.id]
            ? `Badge gagné : ${room.reward.badge}`
            : open
              ? `${p.seen} œuvre${p.seen > 1 ? 's' : ''} vue${p.seen > 1 ? 's' : ''} sur ${p.total}`
              : `Verrouillée : réussissez le quiz de la salle ${room.number - 1}`
          const shot = room.artworks.find((a) => a.image)
          const inner = (
            <>
              <span className="room-shot" aria-hidden="true">
                {shot && <img src={asset(shot.image)} alt="" loading="lazy" />}
              </span>
              <span className="room-num" aria-hidden="true">
                {open ? room.number : '🔒'}
              </span>
              <span className="room-text">
                <span className="room-name">
                  <span className="sr-only">Salle {room.number} · </span>
                  {room.name}
                </span>
                <span className="room-period">{room.period}</span>
                <span className="room-status">
                  {passed[room.id] && <span aria-hidden="true">{room.reward.icon} </span>}
                  {status}
                </span>
                {open && (
                  <span className="bar" aria-hidden="true" style={{ '--v': passed[room.id] ? 1 : p.seen / p.total }}>
                    <span />
                  </span>
                )}
              </span>
            </>
          )
          return (
            <li key={room.id} style={{ '--c': room.color }}>
              {open ? (
                <a className="room-card" data-card href={`#/visite/${room.id}`}>
                  {inner}
                </a>
              ) : (
                <div className="room-card is-locked" data-card>
                  {inner}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function RoomPage({ room }) {
  const visited = useStore((s) => s.visited)
  const passed = useStore((s) => !!s.passed[room.id])
  const p = roomProgress(room, visited)
  const next = nextRoom(room)
  const huntActive = useStore((s) => s.hunt.active)
  const clueFound = useStore((s) => !!s.hunt.found[room.id])
  const letters = useStore((s) => huntCount(s.hunt.found))
  // Artwork cards replay their entrance when the room changes.
  const artRef = useRef(null)
  useStagger(artRef, [room.id])
  useTilt(artRef, [room.id])
  return (
    <div className="page" style={{ '--c': room.color }}>
      <Crumbs room={room} />
      <div className="room-head">
        <PageHeading title={`Salle ${room.number} · ${room.name}`} />
        <p className="room-period">{room.period}</p>
      </div>
      <p className="lead">{room.intro}</p>
      <ListenButton text={room.intro} id={`intro-${room.id}`} label="Écouter la présentation" />

      {huntActive && room.hunt && (
        <section className="hunt-box" aria-labelledby="enigme-titre">
          <h2 id="enigme-titre">
            <span aria-hidden="true">🗝️</span> L'énigme de la salle
          </h2>
          <p className="hunt-clue">« {room.hunt.clue} »</p>
          {clueFound ? (
            <p className="hunt-found">
              <span aria-hidden="true">✔</span> Énigme résolue : lettre <strong>{room.hunt.letter}</strong>.
            </p>
          ) : (
            <>
              <p>Ouvrez l'œuvre que décrit l'énigme pour gagner une lettre.</p>
              <ListenButton text={room.hunt.clue} id={KEYS.clue(room.id)} label="Écouter l'énigme" />
            </>
          )}
          <p>
            <a href="#/chasse">
              Chasse au trésor : {letters} lettre{letters > 1 ? 's' : ''} sur {huntRooms.length}
            </a>
          </p>
        </section>
      )}

      <h2>Les œuvres</h2>
      <ul className="art-grid" ref={artRef}>
        {room.artworks.map((a) => (
          <li key={a.id}>
            <a className="art-card" data-card href={`#/visite/${room.id}/${a.id}`}>
              <Poster artwork={a} room={room} faded={!visited[a.id]} decorative />
              <span className="art-title">{a.title}</span>
              <span className="art-year">
                {a.year}
                {a.kind === 'projection' ? ' · projection' : ''}
              </span>
              <span className="art-status">{visited[a.id] ? '✔ Souvenir fixé' : 'Souvenir flou : à visiter'}</span>
            </a>
          </li>
        ))}
      </ul>

      {holoByRoom[room.id] && (
        <>
          <h2>L'hologramme de la salle</h2>
          <HoloPanel holo={holoByRoom[room.id]} level="h3" />
        </>
      )}

      <h2>Le quiz de la salle</h2>
      <p>
        Le portrait de <strong>{room.host.name}</strong> ({room.host.role}) garde la salle et pose le quiz.
      </p>
      {passed ? (
        <div className="reward">
          <p className="reward-title">
            <span aria-hidden="true">{room.reward.icon}</span> Badge gagné : {room.reward.badge}
          </p>
          <p>{room.reward.fragment}</p>
        </div>
      ) : (
        <p>
          {p.complete
            ? 'Vous avez vu toutes les œuvres. Le quiz vous attend.'
            : `Visitez d'abord toutes les œuvres : ${p.seen} sur ${p.total} pour l'instant.`}
        </p>
      )}
      <div className="actions">
        {(p.complete || passed) && (
          <a className={`btn${passed ? '' : ' btn-primary'}`} href={`#/visite/${room.id}/quiz`}>
            {passed ? 'Refaire le quiz' : 'Passer le quiz'}
          </a>
        )}
        {passed && next && (
          <a className="btn btn-primary" href={`#/visite/${next.id}`}>
            Salle suivante : {next.name} →
          </a>
        )}
      </div>
    </div>
  )
}

function ArtworkPage({ room, artwork }) {
  const markVisited = useStore((s) => s.markVisited)
  useEffect(() => markVisited(artwork.id), [artwork.id, markVisited])
  const i = room.artworks.indexOf(artwork)
  const prev = room.artworks[i - 1]
  const next = room.artworks[i + 1]
  return (
    <div className="page" style={{ '--c': room.color }}>
      <Crumbs room={room} last={artwork.title} />
      <ArtworkSheet
        artwork={artwork}
        room={room}
        Heading={PageHeading}
        headingProps={{ title: artwork.title, className: 'sheet-title' }}
      />
      <nav aria-label="Œuvres de la salle" className="actions pager">
        {prev && (
          <a className="btn" href={`#/visite/${room.id}/${prev.id}`}>
            ← {prev.title}
          </a>
        )}
        {next ? (
          <a className="btn btn-primary" href={`#/visite/${room.id}/${next.id}`}>
            Œuvre suivante : {next.title} →
          </a>
        ) : (
          <a className="btn btn-primary" href={`#/visite/${room.id}/quiz`}>
            Passer le quiz de la salle →
          </a>
        )}
        <a className="btn btn-ghost" href={`#/visite/${room.id}`}>
          Retour à la salle
        </a>
      </nav>
    </div>
  )
}

function QuizPage({ room }) {
  return (
    <div className="page" style={{ '--c': room.color }}>
      <Crumbs room={room} last="Quiz" />
      <Quiz
        room={room}
        Heading={PageHeading}
        headingProps={{ title: `Quiz · Salle ${room.number} – ${room.name}`, className: 'quiz-title' }}
        renderActions={({ passed, next }) => (
          <>
            {passed && next && (
              <a className="btn btn-primary" href={`#/visite/${next.id}`}>
                Entrer dans la salle {next.number} : {next.name} →
              </a>
            )}
            <a className="btn" href={`#/visite/${room.id}`}>
              Retour à la salle
            </a>
            {passed && !next && (
              <a className="btn btn-primary" href="#/visite">
                Voir le plan du musée
              </a>
            )}
          </>
        )}
      />
    </div>
  )
}

function Locked({ room }) {
  const previous = rooms[room.index - 1]
  return (
    <div className="page">
      <Crumbs />
      <PageHeading title={`Salle ${room.number} verrouillée`} />
      <p>
        Pour ouvrir « {room.name} », réussissez d'abord le quiz de la salle {previous.number}, « {previous.name} ».
      </p>
      <div className="actions">
        <a className="btn btn-primary" href={`#/visite/${previous.id}`}>
          Aller à la salle {previous.number}
        </a>
      </div>
    </div>
  )
}

function NotFound() {
  return (
    <div className="page">
      <PageHeading title="Page introuvable" />
      <p>Cette salle ou cette œuvre n'existe pas dans le musée.</p>
      <div className="actions">
        <a className="btn btn-primary" href="#/visite">
          Retour au plan du musée
        </a>
      </div>
    </div>
  )
}
