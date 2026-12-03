import { Canvas } from '@react-three/fiber'
import { useEffect } from 'react'
import ArtworkSheet from '../components/ArtworkSheet.jsx'
import HuntPanel from '../components/HuntPanel.jsx'
import Modal from '../components/Modal.jsx'
import PageHeading from '../components/PageHeading.jsx'
import Quiz from '../components/Quiz.jsx'
import { artworkById, EYE, isUnlocked, roomById } from '../data/index.js'
import { stop } from '../lib/speech.js'
import { useStore } from '../state/store.js'
import Hud from './Hud.jsx'
import { player, teleportTo } from './playerState.js'
import Scene from './Scene.jsx'

export default function Museum3D() {
  const activeArtworkId = useStore((s) => s.activeArtworkId)
  const quizRoomId = useStore((s) => s.quizRoomId)
  const closeArtwork = useStore((s) => s.closeArtwork)
  const closeQuiz = useStore((s) => s.closeQuiz)
  const huntOpen = useStore((s) => s.huntOpen)
  const setHuntOpen = useStore((s) => s.setHuntOpen)
  const passed = useStore((s) => s.passed)
  const artwork = activeArtworkId ? artworkById[activeArtworkId] : null
  const quizRoom = quizRoomId ? roomById[quizRoomId] : null

  // Close anything left open when leaving the 3D visit.
  useEffect(
    () => () => {
      useStore.setState({ activeArtworkId: null, quizRoomId: null, nearArtworkId: null, huntOpen: false })
      document.body.style.cursor = ''
    },
    [],
  )

  return (
    <div className="stage">
      <PageHeading title="Visite en 3D" className="sr-only" />
      <p className="sr-only">
        Musée en trois dimensions. Touches Z, Q, S, D ou flèches pour se déplacer, touche E pour ouvrir l'œuvre la plus
        proche. Le plan du musée, le quiz et la chasse au trésor sont accessibles avec la touche Tabulation. Le même contenu existe en{' '}
        <a href="#/visite">visite accessible</a>.
      </p>
      <Canvas
        className="stage-canvas"
        camera={{ fov: 70, near: 0.1, far: 140, position: [player.x, EYE, player.z] }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        tabIndex={0}
        role="application"
        aria-label="Vue 3D du musée. Utilisez les touches Z Q S D ou les flèches pour vous déplacer."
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
      {huntOpen && (
        <Modal
          onClose={() => {
            stop()
            setHuntOpen(false)
          }}
          labelledBy="chasse-titre"
          wide
        >
          <HuntPanel
            headingProps={{ id: 'chasse-titre' }}
            renderGo={(room) =>
              isUnlocked(room, passed) ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    stop()
                    setHuntOpen(false)
                    teleportTo(room)
                  }}
                >
                  Aller à la salle {room.number}
                </button>
              ) : null
            }
          />
        </Modal>
      )}
    </div>
  )
}
