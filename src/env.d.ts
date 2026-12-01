/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_URL?: string
    readonly VITE_PARTNER_ID?: number
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
