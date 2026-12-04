import type { Kategorie } from './kategorie'
import type { Ort } from './ort'
import type { Veranstalter } from './veranstalter'

/**
 * „Ereignis" heißt in der Oberfläche „Veranstaltung".
 * Ein Ereignis bündelt die inhaltlichen Daten, die zugehörigen Termine verweisen darauf.
 */
export type Ereignis = {
    id: number
    ort: Ort
    veranstalter?: Veranstalter | null
    titel: string
    anzahl_termine: number
    untertitel?: string | null
    /** Laut Doku Pflicht, die API liefert für Altdaten aber teilweise `null`. */
    kategorie: Kategorie[] | null
    /** Langtext */
    info?: string | null
    kostenlos: boolean
    /** URL */
    web?: string | null
    /** URL */
    facebook?: string | null
    /** URL */
    insta?: string | null
    picture_url?: string | null
    thumbnail_url?: string | null
}

/** Body für POST /ereignisse und PUT /ereignisse/{id}. Relationen werden als IDs übergeben. */
export type EreignisPayload = {
    titel: string
    untertitel?: string
    ort: number
    veranstalter: number | null
    kategorie: number[]
    kostenlos: boolean
    info?: string
    web?: string
    facebook?: string
    insta?: string
    picture_url?: string
    thumbnail_url?: string
}
