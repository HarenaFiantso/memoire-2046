// Hash router: no server configuration needed to deploy.
// #/            home
// #/3d          3D visit
// #/visite      accessible visit (room list)
// #/visite/:room             room page
// #/visite/:room/quiz        room quiz
// #/visite/:room/:artwork    artwork sheet
// #/chasse      treasure hunt
// #/quetes      characters and side quests
import { useEffect, useState } from 'react'

const parse = () =>
  window.location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent)

export function useRoute() {
  const [parts, setParts] = useState(parse)
  useEffect(() => {
    const on = () => setParts(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return parts
}
