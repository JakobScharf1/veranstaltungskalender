import type { Ort } from './ort'
import type { Veranstalter } from './veranstalter'

export type Partner = {
    id: number
    name: string
    veranstalter: Veranstalter[]
    orte: Ort[]
}

export type PartnerCreatePayload = {
    name: string
}

/** Nutzdaten des Partner-Editdialogs; Zuordnungen werden über separate Sync-Endpunkte gespeichert. */
export type PartnerUpdatePayload = {
    name: string
    veranstalter: number[]
    orte: number[]
}
