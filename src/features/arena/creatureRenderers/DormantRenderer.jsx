import { CREATURE_VIEWBOX, GROUND_Y } from './rendererParts.jsx'

// Dormant_State renderer (Requirement 35.4, 35.6): a dim, static, neutral outline. It is returned by the
// registry for null ids, unknown ids and any form without a renderer, so it must never look like one of
// the five creatures: it is an empty dashed lantern frame on a ground line. It contains no text (all
// meaning lives in the Creature_Text_Alternative and the dormant text that CreatureView shows), no
// animation and no interactive element. Accepts the CreatureRendererProps contract and ignores every prop.
export default function DormantRenderer() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={CREATURE_VIEWBOX}
      className="h-full w-full"
      data-renderer="dormant"
    >
      <g data-dormant-outline="true" opacity="0.4" fill="none" stroke="currentColor" strokeLinecap="round">
        <line data-anchor="ground" x1="50" y1={GROUND_Y} x2="150" y2={GROUND_Y} strokeWidth="2" />
        <path d="M78 190 L72 140 Q72 108 100 108 Q128 108 128 140 L122 190" strokeWidth="2" strokeDasharray="5 6" />
      </g>
    </svg>
  )
}
