import AbilityCard from './AbilityCard.jsx'
import { ABILITY_PALETTE, ABILITY_TYPOGRAPHY, getAbilityCssVars } from './abilityTheme.js'

export const STAGED_NOT_APPLIED_TEXT = 'Staged changes are not applied until you press Deploy'
export const BATTLE_OVER_TEXT = 'The fictional battle is over. Reset or choose a new location to play again.'
export const BATTLE_OVER_TEXT_ID = 'arsenal-battle-over'
export const SCROLL_CUE_TEXT = 'Scroll for more abilities'

const TRAY_CSS_VARS = getAbilityCssVars()

export default function AbilityTray({
  interventions,
  selections,
  deployed,
  battleOver,
  unavailableIds = [],
  stagedDiffersFromDeployed,
  onToggle,
  onIntensityChange,
  onDeploy,
  onWithdraw,
}) {
  return (
    <section
      aria-labelledby="arsenal-heading"
      data-testid="ability-tray"
      className="min-w-0 max-w-full rounded-lg p-3"
      style={{ ...TRAY_CSS_VARS, backgroundColor: ABILITY_PALETTE.night, color: ABILITY_PALETTE.ink }}
    >
      <h2 id="arsenal-heading" className="mb-3 text-xl font-bold" style={ABILITY_TYPOGRAPHY.heading}>
        Abilities
      </h2>
      {stagedDiffersFromDeployed && (
        <p data-testid="staged-not-applied" className="mb-2 text-sm text-amber-200">
          {STAGED_NOT_APPLIED_TEXT}
        </p>
      )}
      {battleOver && (
        <p id={BATTLE_OVER_TEXT_ID} data-testid="battle-over-text" className="mb-2 text-sm font-semibold text-emerald-200">
          {BATTLE_OVER_TEXT}
        </p>
      )}
      <p data-testid="scroll-cue" className="mb-2 text-sm md:hidden" style={{ color: ABILITY_PALETTE.inkMuted }}>
        <span aria-hidden="true">⇆ </span>
        {SCROLL_CUE_TEXT}
      </p>
      <ul
        data-testid="ability-tray-list"
        className="flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto overscroll-x-contain p-1 pb-3 md:grid md:snap-none md:grid-cols-2 md:overflow-visible md:p-0 lg:grid-cols-3"
      >
        {interventions.map((intervention) => (
          <AbilityCard
            key={intervention.id}
            intervention={intervention}
            selection={selections[intervention.id]}
            deployedEntry={deployed[intervention.id]}
            battleOver={battleOver}
            unavailable={unavailableIds.includes(intervention.id)}
            battleOverTextId={BATTLE_OVER_TEXT_ID}
            onToggle={() => onToggle(intervention.id)}
            onIntensityChange={(value) => onIntensityChange(intervention.id, value)}
            onDeploy={() => onDeploy(intervention.id)}
            onWithdraw={() => onWithdraw(intervention.id)}
          />
        ))}
      </ul>
    </section>
  )
}
