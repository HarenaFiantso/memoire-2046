import { useRef } from 'react'
import { artworkById, artworks, asset, huntCount, huntRooms, museum, rooms } from '../data/index.js'
import { useStagger, useTilt } from '../lib/motion.js'
import { useStore } from '../state/store.js'
import ListenButton from './ListenButton.jsx'
import Mnemo from './Mnemo.jsx'
import PageHeading from './PageHeading.jsx'

// Museum photos fanned out on the title screen (decorative: they are described in the rooms).
const SHOTS = ['iphone-2007', 'cdm-2018', 'james-webb', 'fusee-reutilisable', 'crispr', 'voiture-volante']
  .map((id) => artworkById[id])
  .filter((a) => a?.image)

export default function Home() {
  const seen = useStore((s) => artworks.filter((a) => s.visited[a.id]).length)
  const badges = useStore((s) => rooms.filter((r) => s.passed[r.id]).length)
  const huntActive = useStore((s) => s.hunt.active)
  const letters = useStore((s) => huntCount(s.hunt.found))
  const setSettingsOpen = useStore((s) => s.setSettingsOpen)
  const started = seen > 0 || badges > 0

  // Staggered menu entrance, then a slight tilt under the pointer (3deg: the rows are wide).
  const menuRef = useRef(null)
  useStagger(menuRef)
  useTilt(menuRef, [], '[data-card]', 3)

  return (
    <>
      <div className="title-screen">
        <div className="title-art" aria-hidden="true">
          <div className="title-stars" />
          <div className="title-sun" />
          <svg className="title-skyline" viewBox="0 0 1200 120" preserveAspectRatio="none" focusable="false">
            <path
              fillRule="evenodd"
              d="M0 120V92h70V74h60v12h80V66h46v26h110V80h64v12h120V70h50v22h160v-4h20V58h-10v-8l130-36 130 36v8h-10v30h20v4h50V78a40 40 0 0 1 80 0v14h0v28zM800 62h20v26h-20zM836 62h20v26h-20zM872 62h20v26h-20zM908 62h20v26h-20zM944 62h20v26h-20zM980 62h20v26h-20z"
            />
          </svg>
          <div className="title-collage">
            {SHOTS.map((a) => (
              <span key={a.id} className="shot">
                <img src={asset(a.image)} alt="" loading="lazy" />
              </span>
            ))}
          </div>
        </div>

        <div className="title-body">
          <p className="eyebrow">Nuit de l'Info 2026 · 20e édition</p>
          <PageHeading title="Accueil" className="title-logo">
            Mémoire <span>2046</span>
          </PageHeading>
          <p className="lead">{museum.tagline}</p>

          <nav aria-label="Menu principal">
            <ul className="start-menu" ref={menuRef}>
              <li>
                <a className="start-item is-main" data-card href="#/3d">
                  <span className="start-num" aria-hidden="true">
                    01
                  </span>
                  <span className="start-label">{started ? 'Continuer en 3D' : 'Jouer en 3D'}</span>
                  <span className="start-text">Du parvis aux huit salles, en vue RPG : clavier, souris ou joystick tactile.</span>
                </a>
              </li>
              <li>
                <a className="start-item" data-card href="#/visite">
                  <span className="start-num" aria-hidden="true">
                    02
                  </span>
                  <span className="start-label">Visite accessible</span>
                  <span className="start-text">
                    Les mêmes salles en pages : clavier, lecteur d'écran, petit écran, connexion lente.
                  </span>
                </a>
              </li>
              <li>
                <a className="start-item" data-card href="#/chasse">
                  <span className="start-num" aria-hidden="true">
                    03
                  </span>
                  <span className="start-label">Chasse au trésor</span>
                  <span className="start-text">Huit énigmes, huit lettres, un coffre. En 3D comme en pages.</span>
                </a>
              </li>
              <li>
                <a className="start-item" data-card href="#/quetes">
                  <span className="start-num" aria-hidden="true">
                    04
                  </span>
                  <span className="start-label">Quêtes annexes</span>
                  <span className="start-text">Quatre personnages, quatre quêtes : miner, redresser, photographier, allumer.</span>
                </a>
              </li>
              <li>
                <button type="button" className="start-item" data-card onClick={() => setSettingsOpen(true)}>
                  <span className="start-num" aria-hidden="true">
                    05
                  </span>
                  <span className="start-label">Réglages</span>
                  <span className="start-text">Taille du texte, contraste, animations, sous-titres, voix.</span>
                </button>
              </li>
            </ul>
          </nav>

          <div className="save-slot" role="status">
            <p>
              <span className="stat-label">Œuvres vues</span>
              <span className="stat-value">
                {seen}/{artworks.length}
              </span>
            </p>
            <p>
              <span className="stat-label">Badges</span>
              <span className="stat-value">
                {badges}/{rooms.length}
              </span>
            </p>
            {huntActive && (
              <p>
                <span className="stat-label">Lettres</span>
                <span className="stat-value">
                  {letters}/{huntRooms.length}
                </span>
              </p>
            )}
            <p className="save-note">La progression est enregistrée sur cet appareil et commune aux deux visites.</p>
          </div>
        </div>
      </div>

      <div className="home">
        <h2>L'histoire</h2>
        <p>
          En tapant n'importe quoi dans une IA obscure, nous avons été projetés en 2046. Nous y avons vu ce que
          l'Humanité a réussi de mieux en quarante ans. De retour en 2026, nos souvenirs s'effacent déjà : ce musée les
          garde, pour toutes et tous.
        </p>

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
      </div>
    </>
  )
}
