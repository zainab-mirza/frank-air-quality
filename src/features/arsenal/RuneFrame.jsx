import { ABILITY_PALETTE, ABILITY_FRAME, getAbilityStateFrame } from './abilityTheme.js'

const CORNERS = [
  { key: 'tl', style: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 } },
  { key: 'tr', style: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 } },
  { key: 'bl', style: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 } },
  { key: 'br', style: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 } },
]

// Decorative overlay frame for an ability card. Place it absolutely inside the card, as a sibling of
// the content (it holds no children, so controls are never hidden from assistive technology).
// The state shows through border style, width, inner frame and corner brackets, not colour alone.
export default function RuneFrame({ state = 'notStaged', className = '' }) {
  const frame = getAbilityStateFrame(state)
  const color = ABILITY_PALETTE[frame.colorToken]
  const bracket = ABILITY_FRAME.cornerBracketPx
  return (
    <div
      aria-hidden="true"
      data-rune-frame={state}
      data-border-style={frame.borderStyle}
      className={`pointer-events-none absolute inset-0 rounded-lg ${className}`}
      style={{
        borderStyle: frame.borderStyle,
        borderWidth: frame.borderWidthPx,
        borderColor: color,
        boxShadow: frame.glow ? `0 0 ${ABILITY_FRAME.glowBlurPx}px ${ABILITY_PALETTE.glow}` : 'none',
      }}
    >
      {frame.innerBorderStyle !== 'none' && (
        <div
          data-inner-frame={frame.innerBorderStyle}
          className="absolute inset-1 rounded-md"
          style={{ borderStyle: frame.innerBorderStyle, borderWidth: 1, borderColor: color }}
        />
      )}
      {frame.cornerBrackets &&
        CORNERS.map(({ key, style }) => (
          <span
            key={key}
            data-bracket={key}
            className="absolute"
            style={{ width: bracket, height: bracket, borderStyle: 'solid', borderColor: color, ...style }}
          />
        ))}
    </div>
  )
}
