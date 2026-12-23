/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

/** Short commit id of this build, or "dev". Set in vite.config.ts. */
declare const __BUILD_ID__: string

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
