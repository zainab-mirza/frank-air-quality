import { CREATURE_VOID_COLOR } from '../creatureTheme.js'
// Face recipes, keyed by identity.faceType. Positions come from the silhouette geometry (eyes and mouth
// anchors), so a face recipe is reusable by any silhouette.

// Wisp: two tiny hollow eyes. Hidden at the lowest eye intensity.
const HOLLOW_PAIR_OFFSET_X = 10
const HOLLOW_EYE_RX = 5
const HOLLOW_EYE_RY = 8

function HollowPairFace({ geometry, colors }) {
  const [ex, ey] = geometry.eyes
  return (
    <g data-face="hollow-pair">
      {[-1, 1].map((side) => (
        <ellipse key={side} data-eye="hollow" cx={ex + side * HOLLOW_PAIR_OFFSET_X} cy={ey} rx={HOLLOW_EYE_RX} ry={HOLLOW_EYE_RY} fill={colors.eye} />
      ))}
    </g>
  )
}

// Leviathan: four slanted glowing eyes above a jagged furnace maw.
const FURNACE_EYE_OFFSETS = [
  [-26, -2],
  [-9, -6],
  [9, -6],
  [26, -2],
]
const FURNACE_EYE_HALF_WIDTH = 6
const FURNACE_EYE_HALF_HEIGHT = 5

function FurnaceMawFace({ geometry, colors }) {
  const [ex, ey] = geometry.eyes
  const [mx, my] = geometry.mouth
  const maw = [
    `M${mx - 30} ${my - 4}`,
    `L${mx + 30} ${my - 4}`,
    `L${mx + 24} ${my + 10}`,
    `L${mx + 14} ${my + 4}`,
    `L${mx + 6} ${my + 14}`,
    `L${mx} ${my + 4}`,
    `L${mx - 6} ${my + 14}`,
    `L${mx - 14} ${my + 4}`,
    `L${mx - 24} ${my + 10} Z`,
  ].join(' ')
  return (
    <g data-face="furnace-maw">
      {FURNACE_EYE_OFFSETS.map(([dx, dy], i) => {
        const x = ex + dx
        const y = ey + dy
        const d = `M${x - FURNACE_EYE_HALF_WIDTH} ${y} L${x} ${y - FURNACE_EYE_HALF_HEIGHT} L${x + FURNACE_EYE_HALF_WIDTH} ${y} L${x} ${y + FURNACE_EYE_HALF_HEIGHT - 1} Z`
        return <path key={i} data-eye="glow" d={d} fill={colors.eye} />
      })}
      <path data-mouth="furnace" d={maw} fill={colors.aura} stroke={colors.outline} strokeWidth="2" strokeLinejoin="round" />
    </g>
  )
}

// Haze: five glowing eyes of varied sizes drifting in a dark hollow, each with a slit pupil, plus a faint
// jagged mouth slit below.
const DRIFTING_EYES = [
  { dx: -38, dy: 6, rx: 7, ry: 4, opacity: 0.75 },
  { dx: -18, dy: -14, rx: 6, ry: 8, opacity: 0.9 },
  { dx: 6, dy: 4, rx: 12, ry: 8, opacity: 1 },
  { dx: 32, dy: -12, rx: 5, ry: 6, opacity: 0.95 },
  { dx: 44, dy: 12, rx: 8, ry: 4.5, opacity: 0.7 },
]
const DRIFTING_SOCKET_GROW = 3
const DRIFTING_GLOW_GROW = 7
const DRIFTING_GLOW_OPACITY = 0.22
const DRIFTING_PUPIL_RX = 1.8
const MOUTH_SLIT_HALF_WIDTH = 34
const MOUTH_SLIT_TEETH = 8
const MOUTH_SLIT_TOOTH_HEIGHT = 4

function mouthSlitPath(mx, my) {
  const step = (MOUTH_SLIT_HALF_WIDTH * 2) / MOUTH_SLIT_TEETH
  const upper = []
  const lower = []
  for (let i = 0; i <= MOUTH_SLIT_TEETH; i += 1) {
    const x = mx - MOUTH_SLIT_HALF_WIDTH + i * step
    upper.push(`L${x} ${my - (i % 2 === 0 ? 0 : MOUTH_SLIT_TOOTH_HEIGHT)}`)
    lower.unshift(`L${x} ${my + 2 + (i % 2 === 0 ? 0 : MOUTH_SLIT_TOOTH_HEIGHT)}`)
  }
  return `M${upper[0].slice(1)} ${upper.slice(1).join(' ')} ${lower.join(' ')} Z`
}

function DriftingManyFace({ geometry, colors }) {
  const [ex, ey] = geometry.eyes
  const [mx, my] = geometry.mouth
  return (
    <g data-face="drifting-many">
      {DRIFTING_EYES.map(({ dx, dy, rx, ry, opacity }, i) => (
        <g key={i}>
          <ellipse cx={ex + dx} cy={ey + dy} rx={rx + DRIFTING_GLOW_GROW} ry={ry + DRIFTING_GLOW_GROW} fill={colors.eye} fillOpacity={DRIFTING_GLOW_OPACITY * opacity} />
          <ellipse cx={ex + dx} cy={ey + dy} rx={rx + DRIFTING_SOCKET_GROW} ry={ry + DRIFTING_SOCKET_GROW} fill={CREATURE_VOID_COLOR} />
          <ellipse data-eye="drift" cx={ex + dx} cy={ey + dy} rx={rx} ry={ry} fill={colors.eye} fillOpacity={opacity} />
          <ellipse cx={ex + dx} cy={ey + dy} rx={DRIFTING_PUPIL_RX} ry={ry} fill={CREATURE_VOID_COLOR} />
        </g>
      ))}
      <path data-mouth="slit" d={mouthSlitPath(mx, my)} fill={CREATURE_VOID_COLOR} stroke={colors.eye} strokeOpacity="0.45" strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  )
}

// Wraith: two slanted glowing slits deep in the hood void. No mouth.
const SLIT_OFFSET_X = 12
const SLIT_HALF_WIDTH = 8
const SLIT_TILT = 4

function HoodSlitsFace({ geometry, colors }) {
  const [ex, ey] = geometry.eyes
  return (
    <g data-face="hood-slits">
      {[-1, 1].map((side) => {
        const x = ex + side * SLIT_OFFSET_X
        // The outer end of each slit sits lower, giving a narrowed, hostile slant.
        const d = `M${x - SLIT_HALF_WIDTH} ${ey - side * SLIT_TILT} L${x + SLIT_HALF_WIDTH} ${ey + side * SLIT_TILT} L${x + SLIT_HALF_WIDTH} ${ey + side * SLIT_TILT + 3} L${x - SLIT_HALF_WIDTH} ${ey - side * SLIT_TILT + 3} Z`
        return <path key={side} data-eye="slit" d={d} fill={colors.eye} />
      })}
    </g>
  )
}

// Banshee: black hollow sockets with glowing pupils and dark tear streaks, angry brows, and one wide
// open jagged screaming mouth with an inner glow.
const SOCKET_OFFSET_X = 9
const SOCKET_RX = 6
const SOCKET_RY = 9
const SOCKET_TILT_DEG = 14
const PUPIL_R = 2.4
const PUPIL_GLOW_R = 5
const TEAR_LENGTH = 26
const BROW_REACH = 7
const MOUTH_RISE = 8
const MOUTH_WIDTH = 10
const MOUTH_DROP = 24

function ScreamMouthFace({ geometry, colors }) {
  const [ex, ey] = geometry.eyes
  const [mx, my] = geometry.mouth
  const top = my - MOUTH_RISE
  const mouth = [
    `M${mx - MOUTH_WIDTH} ${top + 3}`,
    `L${mx - 5} ${top - 1}`,
    `L${mx} ${top + 2}`,
    `L${mx + 5} ${top - 1}`,
    `L${mx + MOUTH_WIDTH} ${top + 3}`,
    `C${mx + MOUTH_WIDTH + 3} ${my + 10} ${mx + 8} ${my + MOUTH_DROP} ${mx} ${my + MOUTH_DROP}`,
    `C${mx - 8} ${my + MOUTH_DROP} ${mx - MOUTH_WIDTH - 3} ${my + 10} ${mx - MOUTH_WIDTH} ${top + 3} Z`,
  ].join(' ')
  return (
    <g data-face="scream-mouth">
      {[-1, 1].map((side) => {
        const cx = ex + side * SOCKET_OFFSET_X
        return (
          <g key={side}>
            <path data-shape="brow" d={`M${cx - side * BROW_REACH} ${ey - SOCKET_RY - 5} L${cx + side * BROW_REACH} ${ey - SOCKET_RY + 1}`} stroke={CREATURE_VOID_COLOR} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <ellipse data-eye="socket" cx={cx} cy={ey} rx={SOCKET_RX} ry={SOCKET_RY} transform={`rotate(${side * SOCKET_TILT_DEG} ${cx} ${ey})`} fill={CREATURE_VOID_COLOR} />
            <circle cx={cx} cy={ey + 1} r={PUPIL_GLOW_R} fill={colors.eye} fillOpacity="0.3" />
            <circle cx={cx} cy={ey + 1} r={PUPIL_R} fill={colors.eye} />
            <path
              data-shape="tear"
              d={`M${cx} ${ey + SOCKET_RY} L${cx + side * 2} ${ey + SOCKET_RY + TEAR_LENGTH}`}
              stroke={CREATURE_VOID_COLOR}
              strokeOpacity="0.85"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )
      })}
      <path data-mouth="scream" d={mouth} fill={CREATURE_VOID_COLOR} stroke={CREATURE_VOID_COLOR} strokeWidth="1.5" strokeLinejoin="round" />
      <ellipse cx={mx} cy={my + 12} rx="5" ry="7" fill={colors.aura} fillOpacity="0.55" />
    </g>
  )
}

// hidesAtMinEyeIntensity: the face has no visible eyes at the lowest eye intensity (design: Wisp).
export const FACES = {
  'hollow-pair': { Face: HollowPairFace, hidesAtMinEyeIntensity: true },
  'drifting-many': { Face: DriftingManyFace, hidesAtMinEyeIntensity: false },
  'hood-slits': { Face: HoodSlitsFace, hidesAtMinEyeIntensity: false },
  'scream-mouth': { Face: ScreamMouthFace, hidesAtMinEyeIntensity: false },
  'furnace-maw': { Face: FurnaceMawFace, hidesAtMinEyeIntensity: false },
}
