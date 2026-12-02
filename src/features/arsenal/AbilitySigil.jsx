import { getAbilitySigilPath } from './abilitySigils.js'
import { ABILITY_PALETTE, ABILITY_ACCENT_TOKEN_BY_ID, ABILITY_SIGIL_STYLE, getAbilityStateFrame } from './abilityTheme.js'

// Decorative per-ability glyph. The state treatment (outline, ring, filled, broken ring, fading, dim)
// comes from the state frame tokens. Meaning stays in the card text. No animation here.
export default function AbilitySigil({ interventionId, state = 'notStaged', size = 48, className = '' }) {
  const path = getAbilitySigilPath(interventionId)
  if (!path) return null
  const { sigil } = getAbilityStateFrame(state)
  const accent = ABILITY_PALETTE[ABILITY_ACCENT_TOKEN_BY_ID[interventionId]] ?? ABILITY_PALETTE.frame
  const filled = sigil === 'filled' || sigil === 'brokenRing'
  const opacity = sigil === 'dim' ? 0.5 : sigil === 'fading' ? 0.7 : 1
  const { grid, strokeWidth, strokeLinecap, strokeLinejoin } = ABILITY_SIGIL_STYLE
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-sigil-state={sigil}
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      fill="none"
      stroke={accent}
      strokeWidth={strokeWidth}
      strokeLinecap={strokeLinecap}
      strokeLinejoin={strokeLinejoin}
      opacity={opacity}
    >
      {sigil === 'ring' && <circle cx="12" cy="12" r="11" />}
      {sigil === 'brokenRing' && <circle cx="12" cy="12" r="11" strokeDasharray="10 4" />}
      <path d={path} fill={filled ? accent : 'none'} fillOpacity={filled ? 0.35 : 0} />
    </svg>
  )
}
