import HuntPanel from './HuntPanel.jsx'
import PageHeading from './PageHeading.jsx'

export default function Hunt() {
  return (
    <div className="page">
      <HuntPanel
        Heading={PageHeading}
        headingProps={{ title: 'Chasse au trésor' }}
        Sub="h2"
        renderGo={(room) => (
          <a className="btn" href={`#/visite/${room.id}`}>
            Chercher dans la salle {room.number}
          </a>
        )}
      />
      <div className="actions">
        <a className="btn" href="#/visite">
          Plan du musée
        </a>
        <a className="btn" href="#/3d">
          Jouer en 3D
        </a>
      </div>
    </div>
  )
}
