import 'react'

// Allow CSS custom properties (e.g. `--normal-bg`) in style objects without casts.
declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined
  }
}
