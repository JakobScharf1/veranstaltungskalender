import type { Ereignis } from './ereignis'

/** Datum mit optionaler Uhrzeit im Format `2002-03-09T12:00` */
export type ApiDateTime = string

export type Termin = {
    id: number
    veranstaltung: Ereignis
    serie_id?: number | null
    modified_from_series?: boolean
    start: ApiDateTime
    ende?: ApiDateTime | null
    allday: boolean
    /** Langtext */
    info?: string | null
}

export type TerminCountByDay = {
    date: string
    count: number
}

export type TerminSerie = {
    id: number
    veranstaltung: Ereignis
    rrule: string
    dtstart: ApiDateTime
    duration_minutes: number
    allday: boolean
    info?: string | null
    exdates?: string[]
}

/** Body für POST /termine */
export type TerminCreatePayload = {
    /** ID des Ereignisses */
    veranstaltung: number
    start: ApiDateTime
    ende?: ApiDateTime
    allday: boolean
    info?: string
    /** URL */
    picture1?: string
    /** URL */
    picture2?: string
}

/** Body für PUT /termine/{id} – hier sind `id` und `ende` Pflicht. */
export type TerminUpdatePayload = TerminCreatePayload & {
    id: number
    ende: ApiDateTime
}

/** Body für POST /serien */
export type TerminSerieCreatePayload = {
    veranstaltung: number
    rrule: string
    dtstart: ApiDateTime
    duration_minutes: number
    allday: boolean
    info?: string
    exdates: string[]
}

/** Body für PUT /serien/{id}; entspricht dem Create-Payload ohne ID im Body. */
export type TerminSerieUpdatePayload = TerminSerieCreatePayload

/** Query-Parameter für GET /termine */
export type TerminQuery = {
    start?: ApiDateTime
    ende?: ApiDateTime
    kategorie?: string
    veranstalter?: number
    veranstaltungsort?: number
    /** Stadt (Freitext) */
    ort?: string
    titel?: string
    /** ID des Ereignisses */
    veranstaltung?: number
}
