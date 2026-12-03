import 'vue-router'
import type { Rolle } from './auth'

declare module 'vue-router' {
    interface RouteMeta {
        /** Explizite Rollenfreigabe; Superadmins sind nicht automatisch eingeschlossen. */
        rollen?: Rolle[]
    }
}
