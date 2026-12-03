import { useEffect, useRef, useState } from 'react'
import { asset, museum, nextRoom, roomProgress } from '../data/index.js'
import { KEYS, rewardSpeech } from '../data/narration.js'
import { speak } from '../lib/speech.js'
import { prefersReduced, useStore } from '../state/store.js'
import Mnemo from './Mnemo.jsx'

// renderActions({ passed, next }) lets each mode (2D / 3D) offer its own next step.
export default function Quiz({ room, Heading = 'h2', headingProps = {}, renderActions }) {
  const visited = useStore((s) => s.visited)
  const alreadyPassed = useStore((s) => !!s.passed[room.id])
  const passRoom = useStore((s) => s.passRoom)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null) // { score, passed }
  const progress = roomProgress(room, visited)
  const need = museum.quizPassScore
  const next = nextRoom(room)

  // The result appears below the form: scroll it into view.
  const resultRef = useRef(null)
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: 'center', behavior: prefersReduced() ? 'auto' : 'smooth' })
  }, [result])

  const submit = (e) => {
    e.preventDefault()
    const score = room.quiz.filter((q, i) => answers[i] === q.answer).length
    const passed = score >= need
    setResult({ score, passed })
    if (passed) {
      passRoom(room.id)
      speak(rewardSpeech(room), KEYS.reward(room.id))
    }
  }
  const retry = () => {
    setAnswers({})
    setResult(null)
  }

  const host = room.host
  const heading = (
    <>
      <Heading className="quiz-title" {...headingProps}>
        Quiz · Salle {room.number} – {room.name}
      </Heading>
      <div className="quiz-host" style={{ '--c': room.color }}>
        {host.image ? (
          <img src={asset(host.image)} alt={host.alt} width="72" height="90" />
        ) : (
          <Mnemo size={72} color={room.color} />
        )}
        <p>
          <strong>{host.name}</strong>, {host.role}, garde cette salle et vous pose le quiz.
        </p>
      </div>
    </>
  )

  if (!progress.complete && !alreadyPassed) {
    return (
      <div className="quiz">
        {heading}
        <p>
          Avant le quiz, visitez toutes les œuvres de la salle : {progress.seen} sur {progress.total} pour l'instant. Les
          réponses s'y trouvent.
        </p>
        {renderActions?.({ passed: false, next, locked: true })}
      </div>
    )
  }

  return (
    <div className="quiz" style={{ '--c': room.color }}>
      {heading}
      <p className="hint">
        {room.quiz.length} questions. Il faut {need} bonnes réponses pour gagner le badge
        {next ? ' et ouvrir la salle suivante.' : ' final.'}
      </p>
      <form onSubmit={submit}>
        {room.quiz.map((q, qi) => (
          <fieldset key={qi} className="quiz-q" disabled={!!result}>
            <legend>
              {qi + 1}. {q.question}
            </legend>
            {q.choices.map((choice, ci) => {
              const chosen = answers[qi] === ci
              const state = !result ? '' : ci === q.answer ? ' is-right' : chosen ? ' is-wrong' : ''
              return (
                <label key={ci} className={`quiz-choice${state}`}>
                  <input
                    type="radio"
                    name={`q-${room.id}-${qi}`}
                    required
                    checked={chosen}
                    onChange={() => setAnswers((a) => ({ ...a, [qi]: ci }))}
                  />
                  <span>{choice}</span>
                  {result && ci === q.answer && <strong className="quiz-mark">✔ Bonne réponse</strong>}
                  {result && chosen && ci !== q.answer && <strong className="quiz-mark">✘ Votre réponse</strong>}
                </label>
              )
            })}
            {result && <p className="quiz-explain">{q.explanation}</p>}
          </fieldset>
        ))}
        {!result && (
          <button type="submit" className="btn btn-primary">
            Valider mes réponses
          </button>
        )}
      </form>

      <div role="status" aria-live="polite" ref={resultRef}>
        {result && result.passed && (
          <div className="passed">
            <p className="passed-kicker">
              Salle {room.number} · {room.name}
            </p>
            <p className="passed-title grad-text">Mission réussie</p>
            <dl className="passed-stats">
              <div>
                <dt>Bonnes réponses</dt>
                <dd>
                  {result.score}/{room.quiz.length}
                </dd>
              </div>
              <div>
                <dt>Badge gagné</dt>
                <dd>
                  <span aria-hidden="true">{room.reward.icon}</span> {room.reward.badge}
                </dd>
              </div>
              <div>
                <dt>Souvenirs fixés</dt>
                <dd>
                  {progress.seen}/{progress.total}
                </dd>
              </div>
            </dl>
            <p>{room.reward.fragment}</p>
            {next ? (
              <p>
                La salle {next.number}, « {next.name} », est maintenant ouverte.
              </p>
            ) : (
              <p>Vous avez terminé la visite du musée. Merci, et bonne Nuit de l'Info !</p>
            )}
          </div>
        )}
        {result && !result.passed && (
          <div className="passed is-fail">
            <p className="passed-kicker">
              Salle {room.number} · {room.name}
            </p>
            <p className="passed-title">Presque !</p>
            <p>
              <strong>
                {result.score}/{room.quiz.length} : il faut {need} bonnes réponses.
              </strong>
            </p>
            <p>Relisez les fiches des œuvres, puis réessayez : vous pouvez recommencer autant de fois que vous voulez.</p>
          </div>
        )}
      </div>

      {result && (
        <div className="actions">
          {!result.passed && (
            <button type="button" className="btn btn-primary" onClick={retry}>
              Réessayer le quiz
            </button>
          )}
          {renderActions?.({ passed: result.passed, next })}
        </div>
      )}
      {!result && alreadyPassed && <p className="hint">Vous avez déjà réussi ce quiz. Vous pouvez le refaire pour le plaisir.</p>}
    </div>
  )
}
