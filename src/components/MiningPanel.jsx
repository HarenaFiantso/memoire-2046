import { useEffect, useRef } from 'react'
import { MINE_GOAL, mineStats, upgradeCost, UPGRADES } from '../data/npcs.js'
import { countTo, pop } from '../lib/motion.js'
import { useStore } from '../state/store.js'

const fr = (n) => Math.floor(n).toLocaleString('fr-FR')

// Nour's mining farm: mine by clicking, buy machines, and watch the energy budget.
// Shared by the 3D visit (in a modal) and the quests page. Fully keyboard operable.
export default function MiningPanel({ Heading = 'h2', headingProps = {} }) {
  const mine = useStore((s) => s.mine)
  const done = useStore((s) => !!s.quests.done.mine)
  const mineClick = useStore((s) => s.mineClick)
  const buyUpgrade = useStore((s) => s.buyUpgrade)
  const stats = mineStats(mine)
  const total = Math.min(mine.mined, MINE_GOAL)
  const balance = useRef(null)
  const shown = useRef(mine.sats)
  const coin = useRef(null)

  // The balance counts up to its new value.
  useEffect(() => {
    countTo(balance.current, shown.current, mine.sats, fr)
    shown.current = mine.sats
  }, [mine.sats])

  return (
    <section className="mine">
      <Heading {...headingProps}>La ferme de minage de Nour</Heading>
      <p className="hint">
        Minez {fr(MINE_GOAL)} satoshis. Les machines consomment de l'électricité, les panneaux solaires en produisent :
        si la consommation dépasse la capacité, le réseau sature et la production est divisée par deux.
      </p>

      <div className="mine-top">
        <button
          type="button"
          className="mine-btn"
          onClick={() => {
            mineClick()
            pop(coin.current)
          }}
        >
          <span ref={coin} className="mine-coin" aria-hidden="true">
            ₿
          </span>
          <span className="mine-btn-label">Miner</span>
          <span className="mine-btn-gain">+{stats.perClick} satoshi{stats.perClick > 1 ? 's' : ''} par clic</span>
        </button>
        <dl className="mine-stats">
          <div>
            <dt>Solde</dt>
            <dd>
              <span ref={balance}>{fr(mine.sats)}</span> <abbr title="satoshis">sats</abbr>
            </dd>
          </div>
          <div>
            <dt>Total miné</dt>
            <dd>
              {fr(total)} / {fr(MINE_GOAL)}
            </dd>
          </div>
          <div>
            <dt>Production</dt>
            <dd>{stats.perSecond.toLocaleString('fr-FR')} sats/s</dd>
          </div>
        </dl>
      </div>
      <span className="bar" aria-hidden="true" style={{ '--v': total / MINE_GOAL }}>
        <span />
      </span>

      <div className={stats.saturated ? 'mine-energy is-saturated' : 'mine-energy'}>
        <p>
          <span aria-hidden="true">⚡</span> Énergie : <strong>{stats.used} kW</strong> consommés pour{' '}
          <strong>{stats.capacity} kW</strong> de capacité
        </p>
        <span className="bar" aria-hidden="true" style={{ '--v': Math.min(1, stats.used / stats.capacity) }}>
          <span />
        </span>
        <p role="status" aria-live="polite" className="mine-warning">
          {stats.saturated && (
            <>
              <span aria-hidden="true">⚠️</span> Réseau saturé : la production est divisée par deux. Ajoutez un panneau
              solaire.
            </>
          )}
        </p>
      </div>

      <ul className="mine-shop">
        {UPGRADES.map((u) => {
          const cost = upgradeCost(u, mine[u.id])
          const missing = Math.ceil(cost - mine.sats)
          return (
            <li key={u.id}>
              <button type="button" className="mine-up" disabled={missing > 0} onClick={() => buyUpgrade(u.id)}>
                <span className="mine-up-icon" aria-hidden="true">
                  {u.icon}
                </span>
                <span className="mine-up-name">
                  {u.name} <span className="mine-up-owned">× {mine[u.id]}</span>
                </span>
                <span className="mine-up-effect">
                  {u.effect} · {u.kw > 0 ? `consomme ${u.kw} kW` : 'énergie propre'}
                </span>
                <span className="mine-up-cost">
                  {fr(cost)} sats{missing > 0 && <span className="sr-only">, il manque {fr(missing)} satoshis</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <div role="status" aria-live="polite">
        {done && (
          <p className="quest-done">
            <span aria-hidden="true">⛏️</span> Objectif atteint : {fr(MINE_GOAL)} satoshis minés. Badge « Mineur solaire »
            gagné.
          </p>
        )}
      </div>
    </section>
  )
}
