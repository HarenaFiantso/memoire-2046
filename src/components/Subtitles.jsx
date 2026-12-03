import { museum } from '../data/index.js'
import { stop, useSpeech } from '../lib/speech.js'
import { useStore } from '../state/store.js'
import Mnemo from './Mnemo.jsx'

// Hidden while a sheet, quiz or settings modal is open: the text is already on screen.
export default function Subtitles() {
  const enabled = useStore((s) => s.settings.subtitles)
  const inDialog = useStore((s) => !!s.activeArtworkId || !!s.quizRoomId || s.settingsOpen || !!s.menu || !!s.talk || !!s.holo)
  const { speaking, sentence, speaker } = useSpeech()
  if (!enabled || !speaking || !sentence || inDialog) return null
  return (
    <aside className="subtitles" aria-label="Sous-titres">
      {!speaker && <Mnemo size={40} />}
      <p>
        <strong>{speaker || museum.guide.name} : </strong>
        {sentence}
      </p>
      <button type="button" className="btn btn-ghost" onClick={stop}>
        <span aria-hidden="true">⏹</span> <span className="sr-only">Arrêter la lecture</span>
      </button>
    </aside>
  )
}
