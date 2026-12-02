// Trees on a park patch.
export default function GreenSpacesElement() {
  return (
    <g>
      <ellipse cx="200" cy="272" rx="110" ry="10" fill="#166534" />
      {[150, 200, 250].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="240" width="6" height="30" fill="#78350f" />
          <circle cx={x} cy="232" r="18" fill="#22c55e" />
        </g>
      ))}
    </g>
  )
}
