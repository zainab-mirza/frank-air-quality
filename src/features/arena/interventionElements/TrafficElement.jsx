// Dedicated bus/EV lane with a bus and a short row of cars.
export default function TrafficElement() {
  return (
    <g>
      <rect x="40" y="262" width="260" height="14" fill="#1e293b" />
      <rect x="40" y="268" width="260" height="2" fill="#22c55e" />
      <rect x="60" y="248" width="56" height="20" rx="4" fill="#22c55e" />
      <rect x="66" y="252" width="10" height="8" fill="#d1fae5" />
      <rect x="80" y="252" width="10" height="8" fill="#d1fae5" />
      <rect x="94" y="252" width="10" height="8" fill="#d1fae5" />
      <circle cx="74" cy="270" r="4" fill="#0f172a" />
      <circle cx="104" cy="270" r="4" fill="#0f172a" />
      <rect x="190" y="256" width="26" height="12" rx="3" fill="#38bdf8" />
      <rect x="240" y="256" width="26" height="12" rx="3" fill="#fbbf24" />
    </g>
  )
}
