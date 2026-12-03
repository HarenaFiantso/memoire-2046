import { useReducedMotion, useStore } from '../state/store.js'
import Modal from './Modal.jsx'

const SCALES = [1, 1.15, 1.3, 1.5, 1.75]

export default function Settings() {
  const setSettingsOpen = useStore((s) => s.setSettingsOpen)
  return (
    <Modal onClose={() => setSettingsOpen(false)} labelledBy="reglages-titre">
      <h2 id="reglages-titre">Réglages d'accessibilité</h2>
      <SettingsForm />
    </Modal>
  )
}

// The bare form: it also serves as a tab in the 3D pause menu.
export function SettingsForm({ Sub = 'h3' }) {
  const settings = useStore((s) => s.settings)
  const setSetting = useStore((s) => s.setSetting)
  const unlockAll = useStore((s) => s.unlockAll)
  const resetProgress = useStore((s) => s.resetProgress)
  const reduced = useReducedMotion()
  const scaleIndex = Math.max(0, SCALES.indexOf(settings.textScale))

  return (
    <>
      <div className="setting">
        <p id="taille-label" className="setting-label">
          Taille du texte : {Math.round(settings.textScale * 100)} %
        </p>
        <div className="actions" role="group" aria-labelledby="taille-label">
          <button
            type="button"
            className="btn"
            disabled={scaleIndex === 0}
            onClick={() => setSetting('textScale', SCALES[scaleIndex - 1])}
          >
            A− <span className="sr-only">Réduire le texte</span>
          </button>
          <button
            type="button"
            className="btn"
            disabled={scaleIndex === SCALES.length - 1}
            onClick={() => setSetting('textScale', SCALES[scaleIndex + 1])}
          >
            A+ <span className="sr-only">Agrandir le texte</span>
          </button>
        </div>
      </div>

      <label className="setting setting-check">
        <input
          type="checkbox"
          checked={settings.highContrast}
          onChange={(e) => setSetting('highContrast', e.target.checked)}
        />
        <span>Contraste élevé</span>
      </label>

      <label className="setting setting-check">
        <input type="checkbox" checked={reduced} onChange={(e) => setSetting('reduceMotion', e.target.checked)} />
        <span>Réduire les animations</span>
      </label>

      <label className="setting setting-check">
        <input type="checkbox" checked={settings.subtitles} onChange={(e) => setSetting('subtitles', e.target.checked)} />
        <span>Sous-titres du guide vocal</span>
      </label>

      <label className="setting">
        <span className="setting-label">Vitesse de la voix</span>
        <select value={settings.rate} onChange={(e) => setSetting('rate', Number(e.target.value))}>
          <option value={0.8}>Lente</option>
          <option value={1}>Normale</option>
          <option value={1.25}>Rapide</option>
        </select>
      </label>

      <label className="setting">
        <span className="setting-label">Vue de la visite 3D</span>
        <select value={settings.view} onChange={(e) => setSetting('view', e.target.value)}>
          <option value="rpg">Vue RPG : caméra derrière le personnage</option>
          <option value="fps">Première personne : à travers ses yeux</option>
        </select>
      </label>

      <Sub>Progression</Sub>
      <div className="actions">
        <button type="button" className="btn" onClick={unlockAll}>
          Tout débloquer (mode démo)
        </button>
        <button type="button" className="btn" onClick={resetProgress}>
          Recommencer la visite
        </button>
      </div>
    </>
  )
}
