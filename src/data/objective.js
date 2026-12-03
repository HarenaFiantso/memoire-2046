// The current objective in a room, like a mission: see the artworks, pass the quiz,
// reach the next room. Drives the 3D HUD (text + radar marker).
import { doors, nextRoom, placements, roomProgress, rooms } from './index.js'

export function objectiveOf(room, visited, passed) {
  const p = roomProgress(room, visited)
  if (!passed[room.id] && !p.complete) {
    const left = p.total - p.seen
    return {
      kind: 'oeuvres',
      text: `Voir les œuvres de la salle`,
      detail: `${p.seen} sur ${p.total} · encore ${left} souvenir${left > 1 ? 's' : ''} flou${left > 1 ? 's' : ''}`,
      ratio: p.seen / p.total,
      targets: placements.filter((pl) => pl.room === room && !visited[pl.artwork.id]).map((pl) => ({ x: pl.x, z: pl.z })),
    }
  }
  if (!passed[room.id]) {
    return {
      kind: 'quiz',
      text: `Réussir le quiz de ${room.host.name}`,
      detail: 'Son portrait est au centre de la salle',
      ratio: 1,
      targets: [{ x: room.cx, z: room.cz }],
    }
  }
  const next = nextRoom(room)
  if (next && !passed[next.id]) {
    const door = doors.find((d) => d.from === room)
    return {
      kind: 'porte',
      text: `Rejoindre la salle ${next.number} : ${next.name}`,
      detail: 'La porte est ouverte',
      ratio: 1,
      targets: door ? [{ x: door.x, z: door.z }] : [],
    }
  }
  const todo = rooms.find((r) => !passed[r.id])
  if (todo) {
    return {
      kind: 'ailleurs',
      text: `Reprendre la visite salle ${todo.number} : ${todo.name}`,
      detail: 'Ouvrez la carte pour vous y rendre',
      ratio: 1,
      targets: [],
    }
  }
  return {
    kind: 'fini',
    text: 'Musée terminé',
    detail: 'Tous vos souvenirs du futur sont fixés',
    ratio: 1,
    targets: [],
  }
}
