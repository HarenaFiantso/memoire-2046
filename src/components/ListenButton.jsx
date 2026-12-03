import { toggleSpeak, useSpeech } from '../lib/speech.js'

export default function ListenButton({ text, id, label = 'Écouter Mnémo' }) {
  const supported = useSpeech((s) => s.supported)
  const active = useSpeech((s) => s.speaking && s.key === id)
  if (!supported) {
    return <p className="hint">La lecture à voix haute n'est pas disponible sur ce navigateur. Tout le contenu est écrit ci-dessus.</p>
  }
  return (
    <button type="button" className="btn" aria-pressed={active} onClick={() => toggleSpeak(text, id)}>
      <span aria-hidden="true">{active ? '⏹' : '🔊'}</span> {active ? 'Arrêter la lecture' : label}
    </button>
  )
}
