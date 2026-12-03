import { holoCredits } from '../data/holograms.js'
import { artworkById, images, roomById, rooms } from '../data/index.js'
import { useSpeech } from '../lib/speech.js'
import PageHeading from './PageHeading.jsx'

const labelOf = (key) => {
  if (key.startsWith('host-')) {
    const room = rooms.find((r) => `host-${r.id}` === key)
    return room ? `Portrait, salle ${room.number}` : key
  }
  return artworkById[key]?.title || key
}

export default function Credits() {
  const entries = Object.entries(images)
  const source = useSpeech((s) => s.source)
  return (
    <div className="page">
      <PageHeading title="Crédits" />
      <h2>Photos</h2>
      {entries.length === 0 ? (
        <p>Aucune photo pour l'instant : les affiches sont dessinées par le site.</p>
      ) : (
        <>
          <p>Toutes les photos viennent de Wikimedia Commons, sous licence libre. Merci à leurs auteurs.</p>
          <div className="table-scroll">
            <table className="credits-table">
              <thead>
                <tr>
                  <th scope="col">Œuvre</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Licence</th>
                  <th scope="col">Source</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(([key, img]) => (
                  <tr key={key}>
                    <th scope="row">{labelOf(key)}</th>
                    <td>{img.author || 'Inconnu'}</td>
                    <td>{img.license}</td>
                    <td>
                      <a href={img.source} target="_blank" rel="noreferrer">
                        Voir la source<span className="sr-only"> de « {labelOf(key)} » (nouvel onglet)</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <h2>Vidéos des hologrammes</h2>
      <p>
        Les extraits projetés dans les salles viennent de Wikimedia Commons, sous licence libre. Ils ont été raccourcis,
        réduits et rendus muets. Aucune vidéo ni aucune voix d'une personne réelle n'a été fabriquée.
      </p>
      <div className="table-scroll">
        <table className="credits-table">
          <thead>
            <tr>
              <th scope="col">Vidéo</th>
              <th scope="col">Auteur</th>
              <th scope="col">Licence</th>
              <th scope="col">Modifications</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {holoCredits.map((c) => (
              <tr key={c.roomId}>
                <th scope="row">
                  {c.label} (salle {roomById[c.roomId]?.number})
                </th>
                <td>{c.author}</td>
                <td>{c.license}</td>
                <td>{c.changes}</td>
                <td>
                  <a href={c.source} target="_blank" rel="noreferrer">
                    Voir la source<span className="sr-only"> de « {c.label} » (nouvel onglet)</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Textures</h2>
      <p>
        Parquet, plâtre et marbre : <a href="https://polyhaven.com" target="_blank" rel="noreferrer">Poly Haven</a>,
        licence CC0 (domaine public).
      </p>
      <h2>Police</h2>
      <p>
        Titres et boutons : Barlow Condensed, de Jeremy Tribby, licence SIL Open Font License 1.1. La police est servie
        par le site, sans appel à un service extérieur.
      </p>
      <h2>Animations</h2>
      <p>
        Animations des cartes : <a href="https://gsap.com" target="_blank" rel="noreferrer">GSAP</a>, sous sa licence
        standard gratuite. La bibliothèque est servie par le site.
      </p>
      <h2>Voix et personnages</h2>
      <p>
        {source === 'google'
          ? 'Voix de synthèse Google Cloud Text-to-Speech.'
          : 'Voix de synthèse de votre navigateur (Web Speech API).'}{' '}
        Mnémo, Nour, Basile, Inès et Maël sont des personnages de fiction : aucune voix n'imite une personne réelle.
      </p>
      <div className="actions">
        <a className="btn" href="#/">
          Retour à l'accueil
        </a>
      </div>
    </div>
  )
}
