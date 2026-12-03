import { artworks, museum, rooms } from '../data/index.js'
import { useStore } from '../state/store.js'
import ListenButton from './ListenButton.jsx'
import Mnemo from './Mnemo.jsx'
import PageHeading from './PageHeading.jsx'

export default function Home() {
  const seen = useStore((s) => artworks.filter((a) => s.visited[a.id]).length)
  const badges = useStore((s) => rooms.filter((r) => s.passed[r.id]).length)
  return (
    <div className="home">
      <div className="hero">
        <p className="eyebrow">Nuit de l'Info 2026 · 20e édition</p>
        <PageHeading title="Accueil">Mémoire 2046</PageHeading>
        <p className="lead">{museum.tagline}</p>
        <p>
          En tapant n'importe quoi dans une IA obscure, nous avons été projetés en 2046. Nous y avons vu ce que
          l'Humanité a réussi de mieux en quarante ans. De retour en 2026, nos souvenirs s'effacent déjà : ce musée
          les garde, pour toutes et tous.
        </p>
      </div>

      <div className="guide-card">
        <Mnemo size={72} />
        <div>
          <p>
            <strong>{museum.guide.name}</strong>, {museum.guide.role}
          </p>
          <p>{museum.guide.welcome}</p>
          <ListenButton text={museum.guide.welcome} id="accueil" label="Écouter l'accueil" />
        </div>
      </div>

      <h2>Choisissez votre visite</h2>
      <ul className="choices">
        <li>
          <a className="choice" href="#/visite">
            <span className="choice-icon" aria-hidden="true">📖</span>
            <span className="choice-title">Visite accessible</span>
            <span className="choice-text">
              Les mêmes salles, sous forme de pages. Se parcourt au clavier, au lecteur d'écran, sur un petit écran ou
              avec une connexion lente.
            </span>
          </a>
        </li>
        <li>
          <a className="choice" href="#/3d">
            <span className="choice-icon" aria-hidden="true">🏛️</span>
            <span className="choice-title">Visite en 3D</span>
            <span className="choice-text">
              Marchez dans le musée : touches ZQSD ou flèches, souris pour regarder, ou joystick tactile sur mobile.
            </span>
          </a>
        </li>
        <li>
          <a className="choice" href="#/chasse">
            <span className="choice-icon" aria-hidden="true">🗝️</span>
            <span className="choice-title">Chasse au trésor</span>
            <span className="choice-text">
              Huit énigmes, une par salle. Trouvez les œuvres qu'elles décrivent, réunissez huit lettres et ouvrez le
              coffre. Se joue en 3D comme en visite accessible.
            </span>
          </a>
        </li>
      </ul>

      <p className="progress-line" role="status">
        Votre visite : {seen} œuvre{seen > 1 ? 's' : ''} sur {artworks.length} · {badges} badge{badges > 1 ? 's' : ''} sur{' '}
        {rooms.length}. La progression est commune aux deux modes.
      </p>
    </div>
  )
}
