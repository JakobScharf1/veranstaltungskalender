export type User = {
    id: number
    username: string
    email: string
    vorname?: string | null
    nachname?: string | null
    partner_ids: number[]
    admin: boolean
}

/** Body für PUT /users/{user}; Superadmins werden nicht über diese Route geändert. */
export type UserUpdatePayload = {
    vorname: string | null
    nachname: string | null
    email: string
    admin: boolean
    partner_ids: number[]
}

/** Body für POST /users */
export type UserCreatePayload = {
    username: string
    email: string
    vorname: string
    nachname: string
    partner_ids: number[]
    admin: boolean
    /** Mindestens 8 Zeichen */
    password: string
}
