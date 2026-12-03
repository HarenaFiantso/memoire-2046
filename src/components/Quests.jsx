import { npcById, npcKey, quests } from '../data/npcs.js'
import { useStore } from '../state/store.js'
import ListenButton from './ListenButton.jsx'
import MiningPanel from './MiningPanel.jsx'
import NpcFace from './NpcFace.jsx'
import PageHeading from './PageHeading.jsx'
import QuestsPanel from './QuestsPanel.jsx'

// Everything the 3D visit offers can be done here, by keyboard or screen reader.
export default function Quests() {
  const done = useStore((s) => quests.filter((q) => s.quests.done[q.id]).length)
  const mnemo = npcById.mnemo
  return (
    <div className="page">
      <PageHeading title="Quêtes annexes" />
      <p className="lead">
        Devant le musée s'étend un parvis dallé, au coucher du soleil : un bassin, cinq arbres, quatre lanternes et la
        façade claire du musée, sous son enseigne. Quatre habitués du lieu y ont besoin d'aide. Chacun parle avec sa
        propre voix et confie une quête.{' '}
        <strong>
          {done} quête{done > 1 ? 's' : ''} terminée{done > 1 ? 's' : ''} sur {quests.length}.
        </strong>
      </p>

      <section className="quest-card quest-guide" aria-labelledby="guide-titre">
        <header className="quest-head">
          <NpcFace look="robot" />
          <div>
            <h2 id="guide-titre" className="quest-title">
              {mnemo.name}, à l'entrée
            </h2>
            <p className="quest-who">{mnemo.role}</p>
          </div>
        </header>
        <blockquote className="quest-line">
          <p>« {mnemo.hello} »</p>
        </blockquote>
        <ListenButton text={mnemo.hello} id={npcKey('mnemo', 'hello')} />
        <details className="quest-talk">
          <summary>Poser une question à {mnemo.name}</summary>
          {mnemo.topics.map((t) => (
            <div key={t.id} className="quest-topic">
              <p className="quest-q">{t.q}</p>
              <p>« {t.a} »</p>
              <ListenButton text={t.a} id={npcKey('mnemo', t.id)} />
            </div>
          ))}
        </details>
      </section>

      <QuestsPanel mode="2d" Sub="h2" renderExtra={() => <MiningPanel Heading="h3" />} />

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
