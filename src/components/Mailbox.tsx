export function Mailbox({ size = 96 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* mailbox body */}
      <rect x="6" y="12" width="18" height="11" fill="#f5f5f0" />
      <rect x="8" y="14" width="14" height="7" fill="#000" />
      <rect x="10" y="16" width="10" height="3" fill="#f5f5f0" />
      {/* opening shadow */}
      <rect x="6" y="12" width="3" height="11" fill="#f5f5f0" />
      {/* post */}
      <rect x="14" y="23" width="2" height="6" fill="#f5f5f0" />
      {/* flag */}
      <rect x="24" y="9" width="1" height="8" fill="#f5f5f0" />
      <rect x="25" y="9" width="4" height="3" fill="#f5f5f0" />
    </svg>
  );
}
