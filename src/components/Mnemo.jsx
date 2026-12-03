export default function Mnemo({ size = 64, color = '#ffd24a' }) {
  return (
    <svg className="mnemo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <line x1="32" y1="4" x2="32" y2="13" stroke={color} strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="5" r="4" fill={color} />
      <rect x="10" y="13" width="44" height="36" rx="16" fill="#e8ecff" />
      <rect x="16" y="23" width="32" height="14" rx="7" fill="#0b1030" />
      <circle cx="25" cy="30" r="3.5" fill={color} />
      <circle cx="39" cy="30" r="3.5" fill={color} />
      <rect x="22" y="52" width="20" height="9" rx="4.5" fill="#e8ecff" />
    </svg>
  )
}
