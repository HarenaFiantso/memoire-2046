import { useRef } from 'react'
import { artworkById, asset, roomById } from '../data/index.js'
import { LANTERN_COUNT, npcById, npcKey, PHOTO_GOAL, quests, TILTED } from '../data/npcs.js'
import { PARVIS } from '../data/plan.js'
import { useStagger, useTilt } from '../lib/motion.js'
import { questProgress, useStore } from '../state/store.js'
import ListenButton from './ListenButton.jsx'
import NpcFace from './NpcFace.jsx'

// Side quests and the characters who give them. Shared by the accessible quests page
// (mode '2d': everything happens here) and the 3D pause menu
// (mode '3d': progress only, the actions happen in the museum).
export default function QuestsPanel({ mode = '2d', Sub = 'h2', onMine, renderExtra }) {
  const scope = useRef(null)
  const q = useStore((s) => s.quests)
  const mine = useStore((s) => s.mine)
  const startQuest = useStore((s) => s.startQuest)
  const fixFrame = useStore((s) => s.fixFrame)
  const lightLantern = useStore((s) => s.lightLantern)
  useStagger(scope, [mode])
  useTilt(scope, [q.photos.length], '[data-tilt]', 9)

  return (
    <ul className="quest-list" ref={scope}>
      {quests.map((quest) => {
        const npc = npcById[quest.npc]
        const started = !!q.started[quest.id]
        const done = !!q.done[quest.id]
        const p = questProgress(quest.id, q, mine)
        const line = done ? 'done' : started ? 'progress' : 'hello'
        return (
          <li key={quest.id} data-card className={`quest-card${done ? ' is-done' : ''}`}>
            <header className="quest-head">
              <NpcFace look={npc.look} />
              <div>
                <Sub className="quest-title">
                  <span aria-hidden="true">{quest.reward.icon}</span> {quest.title}
                </Sub>
                <p className="quest-who">
                  <strong>{npc.name}</strong> · {npc.role} · {npc.where}
                </p>
              </div>
              <p className={`quest-state${done ? ' is-done' : ''}`}>
                {done ? '✓ Terminée' : started ? 'En cours' : 'Nouvelle'}
              </p>
            </header>

            <blockquote className="quest-line">
              <p>« {npc[line]} »</p>
            </blockquote>
            <ListenButton text={npc[line]} id={npcKey(npc.id, line)} voice={npc.voice} speaker={npc.name} label={`Écouter ${npc.name}`} />

            <p className="quest-goal">
              Objectif : {quest.goal}.{' '}
              <strong>
                {p.value.toLocaleString('fr-FR')} sur {p.total.toLocaleString('fr-FR')}
              </strong>
            </p>
            <span className="bar" aria-hidden="true" style={{ '--v': p.value / p.total }}>
              <span />
            </span>

            {!started && (
              <div className="actions">
                <button type="button" className="btn btn-primary" onClick={() => startQuest(quest.id)}>
                  Accepter la quête
                </button>
              </div>
            )}

            {started && quest.id === 'mine' && (
              <>
                {onMine && !done && (
                  <div className="actions">
                    <button type="button" className="btn btn-primary" onClick={onMine}>
                      Ouvrir la ferme de minage
                    </button>
                  </div>
                )}
                {renderExtra?.(quest)}
              </>
            )}

            {started && quest.id === 'cadres' && (
              <ul className="quest-steps">
                {TILTED.map((id) => {
                  const a = artworkById[id]
                  const room = roomById[a.roomId]
                  const fixed = !!q.frames[id]
                  return (
                    <li key={id}>
                      <span aria-hidden="true">{fixed ? '✓' : '◇'}</span> {a.title}, salle {room.number} :{' '}
                      {fixed ? 'cadre droit' : 'cadre penché'}{' '}
                      {!fixed && mode === '2d' && (
                        <button type="button" className="btn" onClick={() => fixFrame(id)}>
                          Redresser<span className="sr-only"> le cadre de {a.title}</span>
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            {started && quest.id === 'lanternes' && (
              <ul className="quest-steps">
                {PARVIS.lanterns.slice(0, LANTERN_COUNT).map((l, i) => {
                  const lit = !!q.lanterns[i]
                  return (
                    <li key={i}>
                      <span aria-hidden="true">{lit ? '🏮' : '◇'}</span> Lanterne {l.name} : {lit ? 'allumée' : 'éteinte'}{' '}
                      {!lit && mode === '2d' && (
                        <button type="button" className="btn" onClick={() => lightLantern(i)}>
                          Allumer<span className="sr-only"> la lanterne {l.name}</span>
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            {quest.id === 'photos' && (started || q.photos.length > 0) && (
              <>
                <p className="hint">
                  {mode === '2d'
                    ? 'Ouvrez la fiche d’une œuvre, puis choisissez « Photographier ».'
                    : 'Devant un tableau, touche F ou bouton « Photographier ».'}{' '}
                  {q.photos.length < PHOTO_GOAL ? `Encore ${PHOTO_GOAL - q.photos.length}.` : ''}
                </p>
                {q.photos.length > 0 && (
                  <ul className="album" aria-label="Album photo">
                    {q.photos.map((id) => {
                      const a = artworkById[id]
                      const room = roomById[a.roomId]
                      const inner = (
                        <>
                          {a.image ? (
                            <img src={asset(a.image)} alt={a.alt} loading="lazy" />
                          ) : (
                            <span className="album-icon" role="img" aria-label={a.alt}>
                              {a.icon}
                            </span>
                          )}
                          <span className="album-caption">
                            {a.title} · {a.year}
                          </span>
                        </>
                      )
                      return (
                        <li key={id} data-tilt className="album-shot">
                          {mode === '2d' ? <a href={`#/visite/${room.id}/${a.id}`}>{inner}</a> : inner}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )}

            <details className="quest-talk">
              <summary>Poser une question à {npc.name}</summary>
              {npc.topics.map((t) => (
                <div key={t.id} className="quest-topic">
                  <p className="quest-q">{t.q}</p>
                  <p>« {t.a} »</p>
                  <ListenButton text={t.a} id={npcKey(npc.id, t.id)} voice={npc.voice} speaker={npc.name} label={`Écouter ${npc.name}`} />
                </div>
              ))}
            </details>
          </li>
        )
      })}
    </ul>
  )
}
