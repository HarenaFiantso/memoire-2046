import { asset } from '../data/index.js'

// Shows the artwork image when the JSON provides one, else a generated poster (icon + year).
// faded: memory not visited yet, so blurred.
export default function Poster({ artwork, room, faded = false, decorative = false }) {
  const cls = `poster${faded ? ' is-faded' : ''}`
  if (artwork.image) {
    return (
      <div className={cls} style={{ '--c': room.color }}>
        <img src={asset(artwork.image)} alt={decorative ? '' : artwork.alt} loading="lazy" />
      </div>
    )
  }
  return (
    <div
      className={cls}
      style={{ '--c': room.color }}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : artwork.alt}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <span className="poster-icon" aria-hidden="true">
        {artwork.icon}
      </span>
      <span className="poster-year" aria-hidden="true">
        {artwork.year}
      </span>
    </div>
  )
}
