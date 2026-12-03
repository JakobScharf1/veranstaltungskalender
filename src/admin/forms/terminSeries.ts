import { RRule, type Options } from 'rrule'
import type { TerminForm, TerminSerie, TerminSerieCreatePayload, TerminWiederholungForm, TerminWiederholungsFrequenz } from '@/types'
import { parseApiDateTime, toApiDateTime } from '@/utils/date'

const FREQUENCIES = {
    daily: RRule.DAILY,
    weekly: RRule.WEEKLY,
    monthly: RRule.MONTHLY,
    yearly: RRule.YEARLY
} as const

const WEEKDAYS = [RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA, RRule.SU]
const WEEKDAY_LABELS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const RULE_FREQUENCIES = new Map<number, TerminWiederholungsFrequenz>([
    [RRule.DAILY, 'daily'],
    [RRule.WEEKLY, 'weekly'],
    [RRule.MONTHLY, 'monthly'],
    [RRule.YEARLY, 'yearly']
])

function toFloatingUtcDate(date: Date, endOfDay = false): Date {
    return new Date(Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        endOfDay ? 23 : date.getHours(),
        endOfDay ? 59 : date.getMinutes(),
        endOfDay ? 59 : 0
    ))
}

function normalizeAllDayDate(date: Date, allday: boolean): Date {
    if (!allday) return date
    return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function createTerminSerieForm(serie: TerminSerie): TerminForm {
    const start = parseApiDateTime(serie.dtstart)
    const rule = RRule.fromString(serie.rrule)
    const frequency = RULE_FREQUENCIES.get(rule.options.freq)

    if (!frequency) {
        throw new Error('Die Wiederholungsfrequenz der Serie wird nicht unterstützt.')
    }

    const until = rule.options.until
    const count = rule.options.count
    const endeAm = until
        ? new Date(until.getUTCFullYear(), until.getUTCMonth(), until.getUTCDate())
        : null
    const wochentage = frequency === 'weekly' ? [...rule.options.byweekday] : []
    if (frequency === 'weekly' && wochentage.length === 0) {
        wochentage.push((start.getDay() + 6) % 7)
    }

    return {
        veranstaltung: serie.veranstaltung.id,
        start,
        ende: new Date(start.getTime() + serie.duration_minutes * 60_000),
        allday: serie.allday,
        info: serie.info ?? '',
        wiederholung: {
            aktiv: true,
            frequenz: frequency,
            intervall: rule.options.interval,
            wochentage,
            endeTyp: count !== null ? 'count' : until ? 'date' : 'never',
            endeAm,
            anzahl: count ?? 10
        }
    }
}

export function validateTerminWiederholung(recurrence: TerminWiederholungForm, start: Date | null): string | null {
    if (!Number.isInteger(recurrence.intervall) || recurrence.intervall < 1) {
        return 'Das Wiederholungsintervall muss mindestens 1 sein.'
    }

    if (recurrence.frequenz === 'weekly' && recurrence.wochentage.length === 0) {
        return 'Wähle mindestens einen Wochentag aus.'
    }

    if (recurrence.frequenz === 'weekly' && start && !recurrence.wochentage.includes((start.getDay() + 6) % 7)) {
        return 'Der Starttag muss zu den ausgewählten Wochentagen gehören.'
    }

    if (recurrence.endeTyp === 'count' && (!Number.isInteger(recurrence.anzahl) || recurrence.anzahl < 1)) {
        return 'Die Anzahl der Wiederholungen muss mindestens 1 sein.'
    }

    if (recurrence.endeTyp === 'date') {
        if (!recurrence.endeAm) return 'Wähle ein Enddatum aus.'
        if (start && recurrence.endeAm < new Date(start.getFullYear(), start.getMonth(), start.getDate())) {
            return 'Das Enddatum darf nicht vor dem Startdatum liegen.'
        }
        if (start) {
            const latestEndDate = new Date(start.getFullYear(), start.getMonth(), start.getDate())
            latestEndDate.setFullYear(latestEndDate.getFullYear() + 2)
            if (recurrence.endeAm > latestEndDate) return 'Das Enddatum darf höchstens 2 Jahre nach dem Start liegen.'
        }
    }

    return null
}

export function createRRule(recurrence: TerminWiederholungForm, start: Date): string {
    const options: Partial<Options> = {
        freq: FREQUENCIES[recurrence.frequenz],
        interval: recurrence.intervall,
        dtstart: toFloatingUtcDate(start)
    }

    if (recurrence.frequenz === 'weekly') {
        options.byweekday = recurrence.wochentage.map((weekday) => WEEKDAYS[weekday])
    }

    if (recurrence.endeTyp === 'count') {
        options.count = recurrence.anzahl
    }

    if (recurrence.endeTyp === 'date' && recurrence.endeAm) {
        options.until = toFloatingUtcDate(recurrence.endeAm, true)
    }

    const rruleLine = new RRule(options).toString().split('\n').find((line) => line.startsWith('RRULE:'))
    if (!rruleLine) {
        throw new Error('Die Wiederholungsregel konnte nicht erstellt werden.')
    }

    return rruleLine.slice('RRULE:'.length)
}

export function toTerminSerieCreatePayload(form: TerminForm, exdates: string[] = []): TerminSerieCreatePayload {
    if (form.veranstaltung === null || form.veranstaltung === undefined) {
        throw new Error('Bitte wähle eine Veranstaltung aus.')
    }

    if (!(form.start instanceof Date) || Number.isNaN(form.start.getTime())) {
        throw new Error('Bitte wähle ein gültiges Startdatum aus.')
    }

    const start = normalizeAllDayDate(form.start, form.allday)
    const ende = normalizeAllDayDate(form.ende ?? form.start, form.allday)
    const durationStart = toFloatingUtcDate(start)
    const durationEnd = toFloatingUtcDate(ende)
    const durationMinutes = Math.max(0, Math.round((durationEnd.getTime() - durationStart.getTime()) / 60_000))

    return {
        veranstaltung: form.veranstaltung,
        rrule: createRRule(form.wiederholung, form.start),
        dtstart: toApiDateTime(start),
        duration_minutes: durationMinutes,
        allday: form.allday,
        info: form.info,
        exdates: [...exdates]
    }
}

export function describeTerminWiederholung(recurrence: TerminWiederholungForm, start: Date | null): string {
    const singular = {
        daily: 'jeden Tag',
        weekly: 'jede Woche',
        monthly: 'jeden Monat',
        yearly: 'jedes Jahr'
    }[recurrence.frequenz]
    const plural = {
        daily: 'Tage',
        weekly: 'Wochen',
        monthly: 'Monate',
        yearly: 'Jahre'
    }[recurrence.frequenz]
    let summary = recurrence.intervall === 1
        ? `Wiederholt sich ${singular}`
        : `Wiederholt sich alle ${recurrence.intervall} ${plural}`

    if (recurrence.frequenz === 'weekly' && recurrence.wochentage.length > 0) {
        summary += ` am ${recurrence.wochentage.map((day) => WEEKDAY_LABELS[day]).join(', ')}`
    } else if (recurrence.frequenz === 'monthly' && start) {
        summary += ` am ${start.getDate}. des Monats`
        if (start.getDate() > 28) summary += ' (in kürzeren Monaten ausgelassen)'
    } else if (recurrence.frequenz === 'yearly' && start) {
        summary += ` am ${start.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}`
    }

    if (recurrence.endeTyp === 'date' && recurrence.endeAm) {
        summary += ` bis ${recurrence.endeAm.toLocaleDateString('de-DE')}`
    } else if (recurrence.endeTyp === 'count') {
        summary += ` (${recurrence.anzahl} Wiederholungen)`
    } else {
        summary += ' (maximal 2 Jahre)'
    }

    return summary
}
