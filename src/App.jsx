import { lazy, Suspense, useEffect } from 'react'
import Visit2D from './accessible/Visit2D.jsx'
import Credits from './components/Credits.jsx'
import Header from './components/Header.jsx'
import Home from './components/Home.jsx'
import Hunt from './components/Hunt.jsx'
import LoadingScreen from './components/LoadingScreen.jsx'
import Quests from './components/Quests.jsx'
import Settings from './components/Settings.jsx'
import Subtitles from './components/Subtitles.jsx'
import Toast from './components/Toast.jsx'
import { useRoute } from './lib/router.js'
import { stop } from './lib/speech.js'
import { useReducedMotion, useStore } from './state/store.js'

// three.js is only downloaded for the 3D visit, keeping the accessible mode light.
const Museum3D = lazy(() => import('./three/Museum3D.jsx'))

export default function App() {
  const parts = useRoute()
  const settings = useStore((s) => s.settings)
  const settingsOpen = useStore((s) => s.settingsOpen)
  const reduced = useReducedMotion()
  const key = parts.join('/')

  useEffect(() => {
    const el = document.documentElement
    el.style.fontSize = `${settings.textScale * 100}%`
    el.dataset.contrast = settings.highContrast ? 'high' : 'normal'
    el.dataset.motion = reduced ? 'reduced' : 'full'
  }, [settings.textScale, settings.highContrast, reduced])

  // The mining farm ticks once a second, whatever the page.
  useEffect(() => {
    const id = setInterval(() => useStore.getState().mineTick(1), 1000)
    return () => clearInterval(id)
  }, [])

  // Stop the voice on page change.
  useEffect(() => stop, [key])

  let page
  if (parts[0] === '3d') {
    page = (
      <Suspense fallback={<LoadingScreen />}>
        <Museum3D />
      </Suspense>
    )
  } else if (parts[0] === 'visite') {
    page = <Visit2D parts={parts.slice(1)} />
  } else if (parts[0] === 'chasse') {
    page = <Hunt />
  } else if (parts[0] === 'quetes') {
    page = <Quests />
  } else if (parts[0] === 'credits') {
    page = <Credits />
  } else {
    page = <Home />
  }

  return (
    <>
      <a
        className="skip-link"
        href="#contenu"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('contenu')?.focus()
        }}
      >
        Aller au contenu
      </a>
      <Header mode={parts[0] || 'accueil'} />
      <main id="contenu" tabIndex={-1} key={key} className={parts[0] === '3d' ? 'main-3d' : 'main-page'}>
        {page}
      </main>
      {parts[0] !== '3d' && (
        <footer className="footer">
          <p>
            Mémoire 2046 · Nuit de l'Info 2026 · <a href="#/credits">Crédits des images, textures et voix</a>
          </p>
        </footer>
      )}
      {settingsOpen && <Settings />}
      <Subtitles />
      <Toast />
    </>
  )
}
