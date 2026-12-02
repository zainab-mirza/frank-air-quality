// Crane with dust netting and a water sprinkler arc.
export default function ConstructionElement() {
  return (
    <g>
      <rect x="330" y="170" width="6" height="100" fill="#f59e0b" />
      <rect x="300" y="170" width="80" height="5" fill="#f59e0b" />
      <line x1="372" y1="175" x2="372" y2="205" stroke="#e2e8f0" strokeWidth="1.5" />
      <rect x="364" y="205" width="16" height="10" fill="#94a3b8" />
      <rect x="296" y="225" width="44" height="45" fill="#38bdf8" fillOpacity="0.25" stroke="#38bdf8" strokeDasharray="3 3" />
      <path d="M350 270 Q372 232 394 270" stroke="#7dd3fc" strokeWidth="2" fill="none" strokeDasharray="4 3" />
    </g>
  )
}
