import type { User } from './user'

/** Rollen, die die API für Benutzerkonten liefert. */
export type Rolle = 'user' | 'admin' | 'superadmin'

export type ProfilPosition = 'left' | 'center' | 'right'

export type LoginResponse = {
    token: string
}

export type CurrentUser = User & {
    id: number
    username: string
    email: string
    vorname: string
    nachname: string
    partner_id: number | null
    admin: boolean
    superadmin: boolean
}

/** Profildaten für PUT /me */
export type ProfilPayload = {
    email?: string
    vorname?: string
    nachname?: string
    organisation?: string
    weblink?: string
    linktext?: string
    position?: ProfilPosition
}

/** Passwortänderung über PUT /me – `current_password` ist Pflicht. */
export type PasswortPayload = {
    current_password: string
    password: string
}

/** Query-Parameter für POST /email/verification-notification (E-Mail ODER Benutzername) */
export type VerificationRequest = { email: string } | { username: string }
