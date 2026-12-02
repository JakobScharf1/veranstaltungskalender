import type { Ereignis, EreignisForm, EreignisPayload, FormErrors } from '@/types'
import { isBlank, PFLICHTFELD } from './validation'

export function createEreignisForm(item: Ereignis | null): EreignisForm {
    return {
        titel: item?.titel ?? '',
        untertitel: item?.untertitel ?? '',
        ort: item?.ort.id ?? null,
        veranstalter: item?.veranstalter?.id ?? null,
        kategorie: item?.kategorie?.map((kategorie) => kategorie.id) ?? [],
        // Die API liefert `kostenlos` teils als 0/1
        kostenlos: item ? Boolean(item.kostenlos) : true,
        info: item?.info ?? '',
        web: item?.web ?? '',
        facebook: item?.facebook ?? '',
        insta: item?.insta ?? '',
        // Bestehende Bild-URLs werden beim Speichern unverändert übernommen
        picture_url: item?.picture_url ?? '',
        thumbnail_url: item?.thumbnail_url ?? ''
    }
}

export function validateEreignisForm(form: EreignisForm): FormErrors<EreignisForm> {
    const errors: FormErrors<EreignisForm> = {}
    if (isBlank(form.titel)) errors.titel = PFLICHTFELD
    if (form.ort === null) errors.ort = PFLICHTFELD
    if (form.kategorie.length === 0) errors.kategorie = PFLICHTFELD
    return errors
}

/** Darf erst nach erfolgreicher Validierung aufgerufen werden. */
export function toEreignisPayload(form: EreignisForm): EreignisPayload {
    if (form.ort === null || form.kategorie.length === 0) {
        throw new Error('Formular ist unvollständig.')
    }

    return {
        ...form,
        titel: form.titel.trim(),
        ort: form.ort,
        veranstalter: form.veranstalter,
        kategorie: form.kategorie
    }
}
