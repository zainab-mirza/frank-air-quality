import { CREATURE_VOID_COLOR } from '../creatureTheme.js'

// Silhouette recipes, keyed by identity.silhouetteId. Each recipe draws in a "full-height" unit frame
// (the creature at relativeSize 1 spans y 0 to the ground line y 190 of the 200 by 200 viewBox) and names
// the anchor points the face and aura recipes use. The renderer scales the frame by identity.relativeSize.

// ---- Wisp: floating teardrop flame in a lantern-glass outline. No limbs, no ground contact. ----
const WISP_GEOMETRY = {
  core: [100, 112],
  eyes: [100, 108],
  mouth: [100, 128],
  emitters: [[100, 162]],
}
const WISP_STROKE = 5

function WispBody({ colors }) {
  return (
    <g>
      <path d="M88 32 Q100 6 112 32" fill="none" stroke={colors.outline} strokeWidth={WISP_STROKE} strokeLinecap="round" />
      <path
        data-shape="lantern-glass"
        d="M72 40 L72 130 Q72 148 100 148 Q128 148 128 130 L128 40 Z"
        fill={colors.outline}
        fillOpacity="0.14"
        stroke={colors.outline}
        strokeWidth={WISP_STROKE}
        strokeLinejoin="round"
      />
      <rect x="68" y="30" width="64" height="12" rx="4" fill={colors.outline} />
      <path d="M80 148 L120 148 L116 158 L84 158 Z" fill={colors.outline} />
      <path
        data-shape="flame"
        d="M100 50 C112 76 124 96 124 112 A24 24 0 0 1 76 112 C76 96 88 76 100 50 Z"
        fill={colors.body}
      />
      <path
        data-shape="flame-core"
        d="M100 82 C108 98 114 108 114 118 A14 14 0 0 1 86 118 C86 108 92 98 100 82 Z"
        fill={colors.accent}
      />
    </g>
  )
}

// ---- Leviathan: colossal horned smog-demon, pumpkin head, chimney stacks, four heavy limbs. ----
const LEVIATHAN_GEOMETRY = {
  core: [100, 118],
  eyes: [100, 46],
  mouth: [100, 70],
  // Two shoulder stacks, then a body ember source.
  emitters: [
    [47, 52],
    [153, 52],
    [100, 132],
  ],
}
const LEVIATHAN_STROKE = 3

function LeviathanBody({ colors }) {
  const line = { stroke: colors.outline, strokeWidth: LEVIATHAN_STROKE, strokeLinejoin: 'round' }
  return (
    <g>
      <path
        data-shape="trunk"
        d="M32 92 Q36 76 70 80 L130 80 Q164 76 168 92 L172 150 Q172 160 160 162 L40 162 Q28 160 28 150 Z"
        fill={colors.body}
        {...line}
      />
      <rect data-shape="stack" x="38" y="56" width="20" height="36" rx="2" fill={colors.body} {...line} />
      <rect data-shape="stack" x="142" y="56" width="20" height="36" rx="2" fill={colors.body} {...line} />
      <rect x="35" y="51" width="26" height="7" rx="2" fill={colors.accent} />
      <rect x="139" y="51" width="26" height="7" rx="2" fill={colors.accent} />
      <path d="M66 34 Q44 28 38 4 Q58 14 74 26 Z" data-shape="horn" fill={colors.accent} />
      <path d="M134 34 Q156 28 162 4 Q142 14 126 26 Z" data-shape="horn" fill={colors.accent} />
      <ellipse data-shape="pumpkin-head" cx="100" cy="52" rx="40" ry="32" fill={colors.body} {...line} />
      <g fill="none" stroke={colors.outline} strokeWidth="2" strokeOpacity="0.6">
        <path d="M100 21 Q76 52 94 83" />
        <path d="M100 21 Q124 52 106 83" />
        <path d="M100 21 Q58 50 74 78" />
        <path d="M100 21 Q142 50 126 78" />
      </g>
      <rect x="96" y="10" width="10" height="14" rx="2" fill={colors.accent} />
    </g>
  )
}

function LeviathanLimbs({ colors }) {
  const line = { fill: colors.body, stroke: colors.outline, strokeWidth: LEVIATHAN_STROKE, strokeLinejoin: 'round' }
  return (
    <g>
      <path data-shape="arm" d="M32 90 Q10 110 14 150 L36 150 Q38 118 52 100 Z" {...line} />
      <path data-shape="arm" d="M168 90 Q190 110 186 150 L164 150 Q162 118 148 100 Z" {...line} />
      <circle data-shape="fist" cx="25" cy="152" r="12" {...line} />
      <circle data-shape="fist" cx="175" cy="152" r="12" {...line} />
      <rect data-shape="leg" x="58" y="158" width="32" height="26" rx="6" {...line} />
      <rect data-shape="leg" x="110" y="158" width="32" height="26" rx="6" {...line} />
      <rect data-shape="foot" x="52" y="180" width="44" height="10" rx="3" {...line} />
      <rect data-shape="foot" x="104" y="180" width="44" height="10" rx="3" {...line} />
    </g>
  )
}

// ---- Haze: hunched, ragged fog-ghoul shroud with a dark hollow face, torn hem and grasping mist arms. ----
const HAZE_GEOMETRY = {
  core: [100, 125],
  eyes: [100, 98],
  mouth: [100, 126],
  // One line emitter along the ground. The aura spreads fog horizontally from it.
  emitters: [[100, 186]],
}
const HAZE_STROKE = 3
const HAZE_GRADIENT_ID = 'haze-shroud-gradient'

// Ragged, torn top edge: a hunched hump with jagged shoulders (x 24 to 176, ground at y 186).
const HAZE_SHROUD_PATH =
  'M26 186 L24 166 L34 152 L30 136 L46 132 L44 112 L60 108 L62 88 L78 84 L82 66 L96 68 L106 50 L118 66 L132 62 L134 80 L150 84 L146 104 L162 110 L158 128 L174 134 L168 152 L176 166 L174 186 Z'

function HazeBody({ colors }) {
  return (
    <g>
      <defs>
        <linearGradient id={HAZE_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.accent} stopOpacity="0.85" />
          <stop offset="0.35" stopColor={colors.body} stopOpacity="1" />
          <stop offset="1" stopColor={CREATURE_VOID_COLOR} stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <path
        data-shape="mist-sheet"
        d={HAZE_SHROUD_PATH}
        fill={`url(#${HAZE_GRADIENT_ID})`}
        stroke={colors.outline}
        strokeWidth={HAZE_STROKE}
        strokeLinejoin="miter"
      />
      <ellipse data-shape="mist-lobe" cx="60" cy="150" rx="30" ry="14" fill={colors.accent} fillOpacity="0.22" />
      <ellipse data-shape="mist-lobe" cx="104" cy="76" rx="24" ry="10" fill={colors.accent} fillOpacity="0.3" />
      <ellipse data-shape="mist-lobe" cx="146" cy="152" rx="28" ry="13" fill={colors.accent} fillOpacity="0.25" />
      <ellipse data-shape="face-hollow" cx="100" cy="106" rx="46" ry="36" fill={CREATURE_VOID_COLOR} fillOpacity="0.88" />
      <path data-shape="shroud-fold" d="M70 134 L62 172 M92 140 L90 176 M114 140 L118 176 M134 134 L142 170" stroke={colors.outline} strokeOpacity="0.25" strokeWidth="2" fill="none" />
    </g>
  )
}

// Torn hem plus long thin grasping arms of mist that reach out along the ground.
const HAZE_HEM_PATH =
  'M24 178 L176 178 L172 190 L162 180 L156 190 L146 181 L138 190 L128 180 L118 190 L108 181 L98 190 L88 180 L78 190 L68 181 L58 190 L48 180 L38 190 L30 181 Z'
const HAZE_ARM_PATHS = [
  'M44 128 C24 138 10 158 6 180 C14 164 28 152 52 146 Z',
  'M156 128 C176 138 190 158 194 180 C186 164 172 152 148 146 Z',
]
const HAZE_CLAW_PATHS = [
  'M6 180 L0 190 M6 180 L8 190 M6 180 L14 188',
  'M194 180 L200 190 M194 180 L192 190 M194 180 L186 188',
]

function HazeFringe({ colors }) {
  return (
    <g>
      {HAZE_ARM_PATHS.map((d, i) => (
        <path key={i} data-shape="mist-arm" d={d} fill={colors.accent} fillOpacity="0.55" stroke={colors.outline} strokeWidth="2" strokeLinejoin="round" />
      ))}
      {HAZE_CLAW_PATHS.map((d, i) => (
        <path key={i} data-shape="mist-claw" d={d} fill="none" stroke={colors.outline} strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <path data-shape="ragged-fringe" d={HAZE_HEM_PATH} fill={colors.accent} fillOpacity="0.8" stroke={colors.outline} strokeWidth="2" strokeLinejoin="round" />
    </g>
  )
}

// ---- Wraith: tall narrow hooded reaper, dark hood void, tattered hem, long clawed arms. ----
const WRAITH_GEOMETRY = {
  core: [100, 100],
  eyes: [100, 42],
  mouth: [100, 62],
  // One emitter at the cloak hem. The aura trails smoke from it.
  emitters: [[142, 178]],
}
const WRAITH_STROKE = 3

function WraithBody({ colors }) {
  return (
    <g>
      <path
        data-shape="hooded-cloak"
        d="M100 4 C80 4 68 22 68 46 C68 60 62 74 58 100 C54 130 50 150 46 168 L154 168 C150 150 146 130 142 100 C138 74 132 60 132 46 C132 22 120 4 100 4 Z"
        fill={colors.accent}
        stroke={colors.outline}
        strokeWidth={WRAITH_STROKE}
        strokeLinejoin="round"
      />
      <path
        data-shape="hood-void"
        d="M100 14 C86 14 78 28 80 46 C82 60 90 68 100 68 C110 68 118 60 120 46 C122 28 114 14 100 14 Z"
        fill={colors.body}
      />
      <path data-shape="cloak-fold" d="M100 72 L96 160 M84 84 L76 160 M116 84 L124 160" stroke={colors.outline} strokeOpacity="0.35" strokeWidth="2" fill="none" />
    </g>
  )
}

function WraithLimbs({ colors }) {
  const arm = { fill: colors.body, stroke: colors.outline, strokeWidth: WRAITH_STROKE, strokeLinejoin: 'round' }
  const claw = { fill: 'none', stroke: colors.outline, strokeWidth: 3, strokeLinecap: 'round' }
  return (
    <g>
      <path data-shape="arm" d="M70 60 C48 76 34 110 30 142 L38 146 C46 118 58 94 78 76 Z" {...arm} />
      <path data-shape="arm" d="M130 60 C152 76 166 110 170 142 L162 146 C154 118 142 94 122 76 Z" {...arm} />
      <path data-shape="claw" d="M30 142 L20 162 M34 144 L30 166 M38 146 L42 164" {...claw} />
      <path data-shape="claw" d="M170 142 L180 162 M166 144 L170 166 M162 146 L158 164" {...claw} />
    </g>
  )
}

function WraithFringe({ colors }) {
  return (
    <path
      data-shape="tattered-hem"
      d="M46 164 L154 164 L150 178 L142 170 L136 188 L126 174 L118 190 L108 176 L98 190 L88 174 L78 188 L70 172 L60 186 L54 170 L48 178 Z"
      fill={colors.accent}
      stroke={colors.outline}
      strokeWidth="2"
      strokeLinejoin="round"
    />
  )
}

// ---- Banshee: spectral woman with a gaunt pale face, streaming ragged hair, clawed arms, torn fading gown. ----
const BANSHEE_GEOMETRY = {
  core: [100, 110],
  eyes: [100, 46],
  mouth: [100, 70],
  // Three hair-tendril emitters (hair tips), then the mouth emitter that sends shriek rings.
  emitters: [
    [186, 12],
    [192, 34],
    [186, 64],
    [100, 70],
  ],
}
const BANSHEE_STROKE = 2.5
const BANSHEE_GOWN_GRADIENT_ID = 'banshee-gown-gradient'
const BANSHEE_FACE_GRADIENT_ID = 'banshee-face-gradient'

// Torn gown: a narrow neck flaring into long ragged tongues that fade out (no feet).
const BANSHEE_GOWN_PATH =
  'M86 80 C80 110 70 140 46 172 L34 188 L56 176 L58 188 L74 172 L82 190 L94 174 L106 188 L116 172 L128 190 L136 174 L150 188 L156 174 L170 186 C150 146 128 110 114 80 Z'
// Gaunt elongated face with a hollow cheek and a dropped jaw.
const BANSHEE_HEAD_PATH =
  'M100 26 C86 26 82 40 83 54 C84 66 88 80 94 92 L100 96 L106 92 C112 80 116 66 117 54 C118 40 114 26 100 26 Z'

function BansheeBody({ colors }) {
  return (
    <g>
      <defs>
        <linearGradient id={BANSHEE_GOWN_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.accent} stopOpacity="0.9" />
          <stop offset="0.3" stopColor={colors.body} stopOpacity="0.95" />
          <stop offset="1" stopColor={colors.body} stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={BANSHEE_FACE_GRADIENT_ID} cx="0.5" cy="0.4" r="0.7">
          <stop offset="0" stopColor={colors.outline} />
          <stop offset="1" stopColor={colors.accent} />
        </radialGradient>
      </defs>
      <path
        data-shape="flowing-gown"
        d={BANSHEE_GOWN_PATH}
        fill={`url(#${BANSHEE_GOWN_GRADIENT_ID})`}
        stroke={colors.outline}
        strokeWidth={BANSHEE_STROKE}
        strokeLinejoin="round"
      />
      <path data-shape="gown-fold" d="M96 90 L90 170 M104 90 L110 176 M88 96 L70 160 M112 96 L134 160" stroke={CREATURE_VOID_COLOR} strokeOpacity="0.4" strokeWidth="2" fill="none" />
      <path
        data-shape="spectral-head"
        d={BANSHEE_HEAD_PATH}
        fill={`url(#${BANSHEE_FACE_GRADIENT_ID})`}
        stroke={CREATURE_VOID_COLOR}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path data-shape="cheek-hollow" d="M86 62 Q92 72 96 84 M114 62 Q108 72 104 84" stroke={CREATURE_VOID_COLOR} strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" fill="none" />
    </g>
  )
}

// Thin elongated sleeves with pale bony claw fingers, thrown up and out.
const BANSHEE_ARM_PATHS = [
  'M90 82 C70 78 48 64 30 46 L26 54 C44 76 68 98 90 98 Z',
  'M112 82 C134 80 156 84 176 100 L172 110 C152 100 132 100 112 98 Z',
]
const BANSHEE_CLAW_PATHS = [
  'M30 48 L6 26 L24 54 Z M28 52 L0 44 L24 58 Z M26 56 L8 64 L24 60 Z M32 44 L24 18 L36 46 Z',
  'M176 102 L198 84 L178 110 Z M174 106 L200 106 L176 112 Z M172 110 L192 126 L170 114 Z M178 98 L190 74 L182 100 Z',
]

function BansheeLimbs({ colors }) {
  return (
    <g>
      {BANSHEE_ARM_PATHS.map((d, i) => (
        <path key={i} data-shape="arm" d={d} fill={colors.body} stroke={colors.outline} strokeWidth={BANSHEE_STROKE} strokeLinejoin="round" />
      ))}
      {BANSHEE_CLAW_PATHS.map((d, i) => (
        <path key={i} data-shape="claw" d={d} fill={colors.outline} stroke={colors.outline} strokeWidth="1" strokeLinejoin="round" />
      ))}
    </g>
  )
}

// Ragged tapered hair: three strands whip up and out to the right, two long curtains frame the face.
const BANSHEE_HAIR_STRANDS = [
  'M88 34 C108 6 140 6 190 6 C150 14 128 22 108 40 Z',
  'M94 32 C122 18 158 28 196 34 C158 36 132 42 110 46 Z',
  'M98 40 C126 40 160 54 188 66 C156 62 132 58 108 56 Z',
  'M90 30 C96 12 120 6 152 12 C128 18 112 26 104 38 Z',
  'M86 36 C70 40 62 70 52 112 C50 126 46 140 40 152 C66 132 76 100 84 70 Z',
  'M114 38 C128 56 134 84 148 120 C150 132 156 142 164 148 C140 128 124 104 114 74 Z',
]
const BANSHEE_GOWN_WISPS = ['M62 172 C54 180 46 186 38 190', 'M128 178 C140 184 152 190 168 190']

function BansheeFringe({ colors }) {
  return (
    <g>
      {BANSHEE_HAIR_STRANDS.map((d, i) => (
        <path key={i} data-shape="hair-strand" d={d} fill={CREATURE_VOID_COLOR} stroke={colors.accent} strokeWidth="1.5" strokeLinejoin="round" />
      ))}
      {BANSHEE_GOWN_WISPS.map((d, i) => (
        <path key={i} data-shape="gown-wisp" d={d} fill="none" stroke={colors.accent} strokeWidth="3" strokeLinecap="round" strokeOpacity="0.7" />
      ))}
    </g>
  )
}

export const SILHOUETTES = {
  wisp: { geometry: WISP_GEOMETRY, Body: WispBody, Limbs: null, Fringe: null },
  haze: { geometry: HAZE_GEOMETRY, Body: HazeBody, Limbs: null, Fringe: HazeFringe },
  wraith: { geometry: WRAITH_GEOMETRY, Body: WraithBody, Limbs: WraithLimbs, Fringe: WraithFringe },
  banshee: { geometry: BANSHEE_GEOMETRY, Body: BansheeBody, Limbs: BansheeLimbs, Fringe: BansheeFringe },
  leviathan: { geometry: LEVIATHAN_GEOMETRY, Body: LeviathanBody, Limbs: LeviathanLimbs, Fringe: null },
}
