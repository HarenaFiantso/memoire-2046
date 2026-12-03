// Drawn character portrait, with the same muted colors and golden accessory as in 3D.
// Decorative: the character's name is always written next to it.
const LOOKS = {
  casque: { coat: '#3c3f47', skin: '#b98a66' },
  casquette: { coat: '#2b3140', skin: '#e0b89a' },
  appareil: { coat: '#d8d3c8', skin: '#8f6248' },
  chapeau: { coat: '#566056', skin: '#c99f7c' },
}
const GOLD = '#d9b25a'

export default function NpcFace({ look, size = 64 }) {
  const L = LOOKS[look]
  return (
    <svg className="npc-face" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="10" fill="#1f2024" />
      {look === 'robot' ? (
        <>
          <line x1="32" y1="6" x2="32" y2="14" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="6" r="3" fill="#ffd24a" />
          <rect x="13" y="14" width="38" height="30" rx="14" fill="#e8e3d8" />
          <rect x="18" y="22" width="28" height="12" rx="6" fill="#141518" />
          <circle cx="26" cy="28" r="3.2" fill="#ffd24a" />
          <circle cx="38" cy="28" r="3.2" fill="#ffd24a" />
          <rect x="22" y="47" width="20" height="17" rx="6" fill="#e8e3d8" />
        </>
      ) : (
        <>
          <path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill={L.coat} />
          <circle cx="32" cy="29" r="13" fill={L.skin} />
          <circle cx="27" cy="29" r="1.6" fill="#1a1b1f" />
          <circle cx="37" cy="29" r="1.6" fill="#1a1b1f" />
          <path d="M27 35q5 3.5 10 0" fill="none" stroke="#1a1b1f" strokeWidth="1.6" strokeLinecap="round" />
          {look === 'casque' && (
            <>
              <path d="M17 24a15 15 0 0 1 30 0z" fill={GOLD} />
              <rect x="14" y="23" width="36" height="3.5" rx="1.5" fill={GOLD} />
              <rect x="29" y="12" width="6" height="5" rx="1" fill="#fff1d6" />
            </>
          )}
          {look === 'casquette' && (
            <>
              <path d="M18 23c0-9 28-9 28 0z" fill="#1c1f27" />
              <rect x="16" y="22" width="26" height="3.5" rx="1.5" fill="#1c1f27" />
              <rect x="28" y="15" width="8" height="5" rx="1" fill={GOLD} />
            </>
          )}
          {look === 'appareil' && (
            <>
              <path d="M16 22c2-12 30-13 33-2-8-3-22-2-33 2z" fill="#22242a" />
              <rect x="22" y="50" width="20" height="12" rx="2" fill="#1a1b1f" />
              <circle cx="32" cy="56" r="4" fill={GOLD} />
            </>
          )}
          {look === 'chapeau' && (
            <>
              <ellipse cx="32" cy="20" rx="24" ry="4.5" fill="#c9b98a" />
              <path d="M21 20c0-11 22-11 22 0z" fill="#c9b98a" />
              <rect x="21" y="17" width="22" height="2.5" fill={GOLD} />
            </>
          )}
        </>
      )}
    </svg>
  )
}
