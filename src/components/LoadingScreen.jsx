import { useTip } from '../lib/tips.js'

export default function LoadingScreen() {
  const tip = useTip()
  return (
    <div className="loading-screen">
      <div className="loading-card">
        <p className="eyebrow">Visite en 3D</p>
        <p className="loading-title" role="status">
          Chargement du musée…
        </p>
        <p>
          <strong>Astuce :</strong> {tip}
        </p>
        <div className="loading-bar" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  )
}
