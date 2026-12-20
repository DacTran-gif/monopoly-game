import type { MoneyChange } from '../animation/useEffectPlayer'
import { formatMoney } from '../shared/money'

export function MoneyLabels({ changes, playerId }: {
  changes: readonly MoneyChange[]
  playerId?: number
}) {
  return changes.map(({ id, effect, duration }) => {
    const target = effect.type === 'cash' ? effect.playerId : undefined
    if (target !== playerId) return null
    const gain = effect.amount > 0
    return (
      <span key={id} className="money-label" style={{ animationDuration: `${duration}ms` }} data-gain={gain} aria-hidden="true">
        {gain ? '+' : '−'}{formatMoney(Math.abs(effect.amount), true)}
      </span>
    )
  })
}
