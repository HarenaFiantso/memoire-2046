// Lets the museum show through while the scene finishes loading.
import { useProgress } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { useTip } from '../lib/tips.js'
import { rooms } from '../data/index.js'
import { useStore } from '../state/store.js'

export default function Briefing() {
  const ref = useRef(null)
  const closeBriefing = useStore((s) => s.closeBriefing)
  const tip = useTip()
  const active = useProgress((s) => s.active)
  const progress = useProgress((s) => s.progress)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog ref={ref} className="brief" aria-labelledby="depart-titre" onClose={closeBriefing}>
      <div className="brief-inner">
        <p className="eyebrow">Mémoire 2046 · Visite en 3D</p>
        <h2 id="depart-titre" className="brief-title">
          Sauvez vos <span className="grad-text">souvenirs</span>
        </h2>
        <p>
          {rooms.length} salles, de 2006 à 2046. Dans chaque salle, approchez-vous des œuvres floues pour fixer vos
          souvenirs, puis réussissez le quiz du gardien : la porte suivante s'ouvre.
        </p>

        <div className="only-pointer">
          <ul className="brief-keys">
            <li>
              <span className="keys">
                <kbd>Z</kbd>
                <kbd>Q</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd>
              </span>
              ou les flèches : se déplacer
            </li>
            <li>
              <span className="keys">
                <kbd>Souris</kbd>
              </span>
              glisser pour regarder autour de soi
            </li>
            <li>
              <span className="keys">
                <kbd>E</kbd>
              </span>
              agir : parler à un personnage, ouvrir l'œuvre proche ou le quiz
            </li>
            <li>
              <span className="keys">
                <kbd>V</kbd>
              </span>
              changer de vue : RPG (derrière le personnage) ou première personne
            </li>
            <li>
              <span className="keys">
                <kbd>M</kbd>
              </span>
              la carte, pour se téléporter
            </li>
            <li>
              <span className="keys">
                <kbd>Échap</kbd>
              </span>
              le menu : progression, quêtes, chasse au trésor, réglages
            </li>
          </ul>
        </div>
        <div className="only-touch">
          <ul className="brief-keys">
            <li>Joystick, en bas à gauche : se déplacer</li>
            <li>Glisser le doigt : regarder autour de soi</li>
            <li>Toucher un personnage, une œuvre ou un portrait : parler, ouvrir la fiche ou le quiz</li>
            <li>Toucher le radar : la carte, pour se téléporter</li>
          </ul>
        </div>

        <p className="brief-tip">
          <strong>Astuce :</strong> {tip}
        </p>
        {active && (
          <div className="loading-bar" aria-hidden="true">
            <span style={{ width: `${Math.round(progress)}%` }} />
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={() => ref.current?.close()}>
            Commencer la visite
          </button>
          <a className="btn" href="#/visite">
            Préférer la visite accessible
          </a>
        </div>
      </div>
    </dialog>
  )
}
