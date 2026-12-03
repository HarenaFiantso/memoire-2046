import { Canvas } from '@react-three/fiber'
import { useEffect } from 'react'
import ArtworkSheet from '../components/ArtworkSheet.jsx'
import HoloPanel from '../components/HoloPanel.jsx'
import MiningPanel from '../components/MiningPanel.jsx'
import Modal from '../components/Modal.jsx'
import PageHeading from '../components/PageHeading.jsx'
import Quiz from '../components/Quiz.jsx'
import { artworkById, EYE, holoByRoom, roomById } from '../data/index.js'
import { npcById } from '../data/npcs.js'
import { stop } from '../lib/speech.js'
import { useStore } from '../state/store.js'
import Briefing from './Briefing.jsx'
import Dialogue from './Dialogue.jsx'
import './hud.css'
import Hud from './Hud.jsx'
import PauseMenu from './PauseMenu.jsx'
import { player, teleportTo } from './playerState.js'
import Scene from './Scene.jsx'

export default function Museum3D() {
  const activeArtworkId = useStore((s) => s.activeArtworkId)
  const quizRoomId = useStore((s) => s.quizRoomId)
  const closeArtwork = useStore((s) => s.closeArtwork)
  const closeQuiz = useStore((s) => s.closeQuiz)
  const menu = useStore((s) => s.menu)
  const briefing = useStore((s) => s.briefing)
  const talk = useStore((s) => s.talk)
  const mining = useStore((s) => s.mining)
  const setMining = useStore((s) => s.setMining)
  const holo = useStore((s) => (s.holo ? holoByRoom[s.holo] : null))
  const closeHolo = useStore((s) => s.closeHolo)
  const artwork = activeArtworkId ? artworkById[activeArtworkId] : null
  const quizRoom = quizRoomId ? roomById[quizRoomId] : null

  // Close anything left open when leaving the 3D visit.
  useEffect(
    () => () => {
      useStore.setState({ activeArtworkId: null, quizRoomId: null, nearArtworkId: null, nearNpc: null, nearThing: null, menu: null, talk: null, mining: false, holo: null })
      document.body.style.cursor = ''
    },
    [],
  )

  return (
    <div className="stage">
      <PageHeading title="Visite en 3D" className="sr-only" />
      <p className="sr-only">
        Musée en trois dimensions. La visite commence dehors, sur le parvis, au coucher du soleil. Touches Z, Q, S, D ou
        flèches pour se déplacer, touche E pour agir : parler à un personnage, ouvrir l'œuvre la plus proche ou le quiz.
        Devant un tableau : L pour l'écouter, F pour le photographier, R pour redresser son cadre. Touche V pour changer
        de vue. Dans chaque salle, un projecteur montre un hologramme : E pour le regarder et lire sa description. M
        pour la carte, Échap pour le menu : progression, quêtes, chasse au trésor, réglages. L'objectif, le radar et le menu sont aussi accessibles avec la touche Tabulation. Le même contenu existe en{' '}
        <a href="#/visite">visite accessible</a>, et les <a href="#/quetes">quêtes annexes</a> aussi.
      </p>
      <Canvas
        className="stage-canvas"
        camera={{ fov: 70, near: 0.1, far: 140, position: [player.x, EYE, player.z] }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        tabIndex={0}
        role="application"
        aria-label="Vue 3D du musée. Utilisez les touches Z Q S D ou les flèches pour vous déplacer, E pour agir."
      >
        <Scene />
      </Canvas>
      <Hud />

      {artwork && (
        <Modal onClose={closeArtwork} labelledBy="fiche-titre" wide>
          <ArtworkSheet artwork={artwork} room={roomById[artwork.roomId]} headingProps={{ id: 'fiche-titre' }} />
        </Modal>
      )}
      {quizRoom && (
        <Modal
          onClose={() => {
            stop()
            closeQuiz()
          }}
          labelledBy="quiz-titre"
          wide
        >
          <Quiz
            room={quizRoom}
            headingProps={{ id: 'quiz-titre' }}
            renderActions={({ passed, next }) =>
              passed && next ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    stop()
                    closeQuiz()
                    teleportTo(next)
                  }}
                >
                  Entrer dans la salle {next.number} : {next.name} →
                </button>
              ) : null
            }
          />
        </Modal>
      )}
      {talk && <Dialogue key={talk} npc={npcById[talk]} />}
      {mining && (
        <Modal onClose={() => setMining(false)} labelledBy="mine-titre" wide>
          <MiningPanel headingProps={{ id: 'mine-titre' }} />
        </Modal>
      )}
      {holo && (
        <Modal
          onClose={() => {
            stop()
            closeHolo()
          }}
          labelledBy="holo-titre"
          wide
        >
          <HoloPanel holo={holo} headingProps={{ id: 'holo-titre' }} autoPlay />
        </Modal>
      )}
      {menu && <PauseMenu />}
      {briefing && <Briefing />}
    </div>
  )
}
