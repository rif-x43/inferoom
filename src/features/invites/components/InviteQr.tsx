import { encode } from 'uqr'

/** Lazy-loaded: the QR encoder only downloads when an admin opens the QR. */
export function InviteQr({ value }: { value: string }) {
  const { data, size } = encode(value, { ecc: 'M', border: 2 })
  let path = ''
  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`
    })
  })

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="QR code for the invite link"
      shapeRendering="crispEdges"
      className="size-56 rounded-2xl bg-white"
    >
      <path d={path} fill="#07071A" />
    </svg>
  )
}
