<script setup lang="ts">
import FormDialog from '@/admin/components/common/FormDialog.vue'
import FormField from '@/admin/components/common/FormField.vue'
import { toEreignisOption } from '@/admin/config/options'
import { useFormState } from '@/admin/composables/useFormState'
import { createTerminForm, validateTerminForm } from '@/admin/forms/terminForm'
import { createTerminSerieForm, describeTerminWiederholung, getMonthlyWeekdayPosition, validateTerminWiederholung } from '@/admin/forms/terminSeries'
import { fetchAllResourceItems } from '@/services/api/resourceCollection'
import { terminService } from '@/services/terminService'
import { useEreignisseStore } from '@/store/ereignisse'
import type { Termin, TerminForm, TerminSavePayload, TerminSerie, TerminWiederholungsEnde, TerminWiederholungsFrequenz, TerminWiederholungsMonatsmuster } from '@/types'
import { formatTerminRange } from '@/utils/date'
import { computed, onMounted, ref, watch } from 'vue'

const props = withDefaults(
    defineProps<{
        item: Termin | null
        serie?: TerminSerie | null
        saving: boolean
        /** Vorauswahl der Veranstaltung beim Anlegen */
        veranstaltungId?: number | null
        /** Blendet die Veranstaltungsauswahl und die dazugehörigen Hinweise aus. */
        showVeranstaltung?: boolean
    }>(),
    { serie: null, veranstaltungId: null, showVeranstaltung: true }
)

const visible = defineModel<boolean>('visible', { required: true })

/** Gibt den validierten Formularzustand zurück; das Payload hängt vom Modus (POST/PUT) ab. */
const emit = defineEmits<{
    save: [payload: TerminSavePayload]
}>()

const ereignisseStore = useEreignisseStore()
const ereignisOptions = computed(() => ereignisseStore.items.map(toEreignisOption))

const today = ref<Date>(new Date())

const isEdit = computed(() => props.item !== null)
const isSeriesEdit = computed(() => props.serie !== null)
const showExistingTermine = computed(() => props.showVeranstaltung && !isEdit.value && !isSeriesEdit.value && props.veranstaltungId !== null)
const recurrenceError = ref<string | null>(null)
const recurrenceFrequencyOptions: { label: string; value: TerminWiederholungsFrequenz }[] = [
    { label: 'Täglich', value: 'daily' },
    { label: 'Wöchentlich', value: 'weekly' },
    { label: 'Monatlich', value: 'monthly' },
    { label: 'Jährlich', value: 'yearly' }
]
const monthlyPatternOptions: { label: string; value: TerminWiederholungsMonatsmuster }[] = [
    { label: 'Kalendertag', value: 'kalendertag' },
    { label: 'Wochentag im Monat', value: 'wochentag' }
]
const monthlyWeekdayOptions = [
    { label: 'Montag', value: 0 },
    { label: 'Dienstag', value: 1 },
    { label: 'Mittwoch', value: 2 },
    { label: 'Donnerstag', value: 3 },
    { label: 'Freitag', value: 4 },
    { label: 'Samstag', value: 5 },
    { label: 'Sonntag', value: 6 }
]
const monthlyPositionOptions = [
    { label: 'Jeden', value: 0 },
    { label: '1.', value: 1 },
    { label: '2.', value: 2 },
    { label: '3.', value: 3 },
    { label: '4.', value: 4 },
    { label: 'Letzter', value: -1 }
]
const recurrenceEndOptions: { label: string; value: TerminWiederholungsEnde }[] = [
    { label: 'Nach 2 Jahren (Standard)', value: 'never' },
    { label: 'Am Datum', value: 'date' },
    { label: 'Nach Anzahl Terminen', value: 'count' }
]
const weekdayOptions = [
    { label: 'Mo', value: 0 },
    { label: 'Di', value: 1 },
    { label: 'Mi', value: 2 },
    { label: 'Do', value: 3 },
    { label: 'Fr', value: 4 },
    { label: 'Sa', value: 5 },
    { label: 'So', value: 6 }
]
const existingTermine = ref<Termin[]>([])
const existingTermineLoading = ref(false)
const existingTermineError = ref<string | null>(null)
let existingTermineRequestId = 0

const { form, errors, reset, submit } = useFormState(
    () => props.serie
        ? createTerminSerieForm(props.serie)
        : createTerminForm(props.item, props.veranstaltungId),
    (terminForm) => validateTerminForm(terminForm, isEdit.value || isSeriesEdit.value)
)
const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/
const startTimeValue = ref('')
const endTimeValue = ref('')
const startTimeError = ref<string | undefined>(undefined)
const endTimeError = ref<string | undefined>(undefined)
const startDatePickerValue = computed<Date | null>({
    get: () => form.value.start,
    set: (date) => {
        form.value.start = date ? combineDateAndTime(date, startTimeValue.value, form.value.start) : null
    }
})
const endDatePickerValue = computed<Date | null>({
    get: () => form.value.ende,
    set: (date) => {
        form.value.ende = date ? combineDateAndTime(date, endTimeValue.value, form.value.ende) : null
    }
})
const startTimeInputValue = computed<string | null>({
    get: () => startTimeValue.value,
    set: (time) => {
        const value = time ?? ''
        startTimeValue.value = value
        startTimeError.value = validateTimeInput(value)
        if (form.value.start && !startTimeError.value) {
            form.value.start = combineDateAndTime(form.value.start, value, form.value.start)
        }
    }
})
const endTimeInputValue = computed<string | null>({
    get: () => endTimeValue.value,
    set: (time) => {
        const value = time ?? ''
        endTimeValue.value = value
        endTimeError.value = validateTimeInput(value)
        if (form.value.ende && !endTimeError.value) {
            form.value.ende = combineDateAndTime(form.value.ende, value, form.value.ende)
        }
    }
})
const recurrenceMinDate = computed(() => {
    const start = form.value.start
    if (!(start instanceof Date) || Number.isNaN(start.getTime())) return undefined
    return new Date(start.getFullYear(), start.getMonth(), start.getDate())
})
const recurrenceMaxDate = computed(() => {
    if (!recurrenceMinDate.value) return undefined
    const maxDate = new Date(recurrenceMinDate.value)
    maxDate.setFullYear(maxDate.getFullYear() + 2)
    return maxDate
})

function formatTime(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function validateTimeInput(value: string): string | undefined {
    if (value === '') return undefined
    return timePattern.test(value) ? undefined : 'Bitte geben Sie eine gültige Uhrzeit im Format HH:mm ein.'
}

function combineDateAndTime(date: Date, time: string, fallbackDate: Date | null): Date {
    const combined = new Date(date)
    const match = time.match(timePattern)
    const hours = match ? Number(match[1]) : time === '' ? 0 : fallbackDate?.getHours() ?? 0
    const minutes = match ? Number(match[2]) : time === '' ? 0 : fallbackDate?.getMinutes() ?? 0
    combined.setHours(hours, minutes, 0, 0)
    return combined
}

function setMonthlyPatternDefaults(): void {
    const recurrence = form.value.wiederholung
    const start = form.value.start
    if (recurrence.monatsmuster !== 'wochentag' || !start) return

    recurrence.monatlicherWochentag = (start.getDay() + 6) % 7
    recurrence.monatlichePosition = getMonthlyWeekdayPosition(start)
}

onMounted(() => {
    void ereignisseStore.load()
})

async function loadExistingTermine(veranstaltungId: number): Promise<void> {
    const requestId = ++existingTermineRequestId
    existingTermine.value = []
    existingTermineError.value = null
    existingTermineLoading.value = true

    try {
        const termine = await fetchAllResourceItems(terminService.getTermine, { veranstaltung: veranstaltungId })
        if (requestId === existingTermineRequestId) existingTermine.value = termine
    } catch (error) {
        if (requestId === existingTermineRequestId) {
            existingTermineError.value = error instanceof Error ? error.message : 'Vorhandene Termine konnten nicht geladen werden.'
        }
    } finally {
        if (requestId === existingTermineRequestId) existingTermineLoading.value = false
    }
}

watch([visible, showExistingTermine, () => props.veranstaltungId], ([isOpen, shouldShow, veranstaltungId]) => {
    if (isOpen && shouldShow && veranstaltungId !== null) {
        void loadExistingTermine(veranstaltungId)
        return
    }

    existingTermineRequestId += 1
    existingTermine.value = []
    existingTermineError.value = null
    existingTermineLoading.value = false
})

watch(visible, (isOpen) => {
    if (isOpen) {
        reset()
        recurrenceError.value = null
        startTimeValue.value = form.value.start ? formatTime(form.value.start) : ''
        endTimeValue.value = form.value.ende ? formatTime(form.value.ende) : ''
        startTimeError.value = undefined
        endTimeError.value = undefined
    }
}, { immediate: true })

watch(
    [
        () => form.value.wiederholung.aktiv,
        () => form.value.wiederholung.frequenz,
        () => form.value.start,
        () => form.value.wiederholung.intervall,
        () => form.value.wiederholung.wochentage.join(','),
        () => form.value.wiederholung.monatsmuster,
        () => form.value.wiederholung.monatlicherWochentag,
        () => form.value.wiederholung.monatlichePosition,
        () => form.value.wiederholung.endeTyp,
        () => form.value.wiederholung.endeAm,
        () => form.value.wiederholung.anzahl
    ],
    ([isActive, frequency, start]) => {
        recurrenceError.value = null
        if (!isActive) {
            return
        }

        if (frequency === 'weekly' && start && form.value.wiederholung.wochentage.length === 0) {
            form.value.wiederholung.wochentage = [(start.getDay() + 6) % 7]
        }
    }
)

function onSubmit(): void {
    const formIsValid = submit()
    recurrenceError.value = form.value.wiederholung.aktiv
        ? validateTerminWiederholung(form.value.wiederholung, form.value.start)
        : null

    const timesAreValid = form.value.allday || (!startTimeError.value && !endTimeError.value)
    if (formIsValid && !recurrenceError.value && timesAreValid) {
        emit('save', {
            form: form.value,
            isSerie: isSeriesEdit.value || (!isEdit.value && form.value.wiederholung.aktiv),
            serieId: props.serie?.id ?? null,
            serieExdates: props.serie?.exdates ?? []
        })
    }
}
</script>

<template>
    <FormDialog
        v-model:visible="visible"
        :header="isSeriesEdit ? 'Terminserie bearbeiten' : item ? 'Termin bearbeiten' : 'Termin anlegen'"
        :saving="saving"
        disable-enter-submit
        @submit="onSubmit"
    >
        <FormField v-if="showVeranstaltung" id="termin-veranstaltung" label="Veranstaltung" required :error="errors.veranstaltung">
            <Select
                v-model="form.veranstaltung"
                input-id="termin-veranstaltung"
                :options="ereignisOptions"
                option-label="label"
                option-value="value"
                :loading="ereignisseStore.loading"
                :disabled="showExistingTermine"
                :invalid="!!errors.veranstaltung"
                :virtual-scroller-options="{ itemSize: 38 }"
                filter
                placeholder="Veranstaltung wählen"
                fluid
            />
            <small class="text-gray-500">Veranstalter und Kategorien sind nur über die Veranstaltung änderbar.</small>

            <small v-if="showExistingTermine && existingTermine.length === 0" class="text-gray-500">Noch keine Termine für diese Veranstaltung vorhanden.</small>

            <section v-else-if="showExistingTermine && existingTermine.length > 0" class="mt-2 rounded-md border border-surface-200 p-3" aria-labelledby="existing-termine-heading">
                <h3 id="existing-termine-heading" class="mb-2 text-sm font-semibold">Bereits vorhandene Termine</h3>
                <p v-if="existingTermineLoading" class="m-0 text-sm text-muted-color" role="status">Termine werden geladen...</p>
                <Message v-else-if="existingTermineError" severity="error" :closable="false">{{ existingTermineError }}</Message>
                <ul v-else class="m-0 flex max-h-32 flex-col gap-1 overflow-y-auto p-0 text-sm">
                    <li v-for="termin in existingTermine" :key="termin.id" class="list-none">
                        {{ formatTerminRange(termin) }}
                    </li>
                </ul>
            </section>
        </FormField>

        <div class="flex items-center gap-3">
            <ToggleSwitch v-model="form.allday" input-id="termin-allday" />
            <label for="termin-allday">Ganztägig</label>
        </div>

        <div class="flex flex-col md:flex-row gap-4">
            <div class="flex flex-col md:flex-row gap-4">
                <FormField id="termin-start" label="Beginn am" required :error="errors.start">
                    <DatePicker
                        v-model="startDatePickerValue"
                        input-id="termin-start"
                        :manual-input="true"
                        :min-date="isSeriesEdit ? undefined : today"
                        date-format="dd.mm.yy"
                        placeholder="TT.MM.JJJJ"
                        :pt="{ pcInputText: { root: { inputmode: 'text' } } }"
                        :invalid="!!errors.start"
                        show-icon
                        fluid
                    />
                </FormField>
                <FormField v-if="!form.allday" id="termin-start-uhrzeit" label="Beginn um" hint="z. B. 14:30" :error="startTimeError">
                    <InputMask
                        v-model="startTimeInputValue"
                        id="termin-start-uhrzeit"
                        mask="99:99"
                        :auto-clear="false"
                        placeholder="HH:mm"
                        :invalid="!!startTimeError"
                        fluid
                    />
                </FormField>
            </div>

            <div class="flex flex-col md:flex-row gap-4">
                <FormField id="termin-ende" label="Ende am" :error="errors.ende">
                    <DatePicker
                        v-model="endDatePickerValue"
                        input-id="termin-ende"
                        :manual-input="true"
                        :min-date="recurrenceMinDate"
                        date-format="dd.mm.yy"
                        placeholder="TT.MM.JJJJ"
                        :pt="{ pcInputText: { root: { inputmode: 'text' } } }"
                        :invalid="!!errors.ende"
                        show-icon
                        :show-button-bar="!isEdit"
                        fluid
                    />
                </FormField>
                <FormField v-if="!form.allday" id="termin-ende-uhrzeit" label="Ende um" hint="z. B. 16:00" :error="endTimeError">
                    <InputMask
                        v-model="endTimeInputValue"
                        id="termin-ende-uhrzeit"
                        mask="99:99"
                        :auto-clear="false"
                        placeholder="HH:mm"
                        :invalid="!!endTimeError"
                        fluid
                    />
                </FormField>
            </div>
        </div>

        <Message v-if="item?.serie_id !== null && item?.serie_id !== undefined" severity="info" :closable="false">
            Dieser Termin gehört zu einer Serie. Änderungen hier gelten nur für diesen Termin.
        </Message>
        <Message v-if="isSeriesEdit" severity="info" :closable="false">
            Änderungen gelten für die gesamte Serie. Individuell geänderte Termine bleiben erhalten.
        </Message>

        <section v-if="!isEdit || isSeriesEdit" class="rounded-md border border-surface-200 p-3">
            <div v-if="!isSeriesEdit" class="flex items-center gap-3">
                <ToggleSwitch v-model="form.wiederholung.aktiv" input-id="termin-wiederholung" />
                <label for="termin-wiederholung" class="font-semibold">Wiederholung einrichten</label>
            </div>

            <div v-if="form.wiederholung.aktiv" class="mt-4 flex flex-col gap-4">
                <div class="flex flex-col md:flex-row gap-4">
                    <FormField id="termin-wiederholung-frequenz" label="Wiederholen">
                        <Select
                            v-model="form.wiederholung.frequenz"
                            input-id="termin-wiederholung-frequenz"
                            :options="recurrenceFrequencyOptions"
                            option-label="label"
                            option-value="value"
                            fluid
                        />
                    </FormField>
                    <FormField id="termin-wiederholung-intervall" label="Alle">
                        <InputNumber
                            v-model="form.wiederholung.intervall"
                            input-id="termin-wiederholung-intervall"
                            :min="1"
                            :max-fraction-digits="0"
                            show-buttons
                            fluid
                        />
                    </FormField>
                </div>

                <FormField v-if="form.wiederholung.frequenz === 'weekly'" id="termin-wiederholung-wochentage" label="An diesen Tagen" hint="Der Starttag muss ausgewählt sein.">
                    <div class="flex flex-wrap gap-x-4 gap-y-2">
                        <label v-for="day in weekdayOptions" :key="day.value" class="inline-flex items-center gap-2">
                            <Checkbox
                                v-model="form.wiederholung.wochentage"
                                :input-id="`termin-wiederholung-${day.value}`"
                                :value="day.value"
                            />
                            <span>{{ day.label }}</span>
                        </label>
                    </div>
                </FormField>

                <div v-if="form.wiederholung.frequenz === 'monthly'" class="flex flex-col gap-4 sm:flex-row">
                    <FormField id="termin-wiederholung-monatsmuster" label="Einheit">
                        <Select
                            v-model="form.wiederholung.monatsmuster"
                            input-id="termin-wiederholung-monatsmuster"
                            :options="monthlyPatternOptions"
                            option-label="label"
                            option-value="value"
                            fluid
                            @change="setMonthlyPatternDefaults"
                        />
                    </FormField>
                    <template v-if="form.wiederholung.monatsmuster === 'wochentag'">
                        <FormField id="termin-wiederholung-monatsposition" label="Rythmus">
                            <Select
                                v-model="form.wiederholung.monatlichePosition"
                                input-id="termin-wiederholung-monatsposition"
                                :options="monthlyPositionOptions"
                                option-label="label"
                                option-value="value"
                                fluid
                            />
                        </FormField>
                        <FormField id="termin-wiederholung-monatswochentag" label="Wochentag">
                            <Select
                                v-model="form.wiederholung.monatlicherWochentag"
                                input-id="termin-wiederholung-monatswochentag"
                                :options="monthlyWeekdayOptions"
                                option-label="label"
                                option-value="value"
                                fluid
                            />
                        </FormField>
                    </template>
                </div>

                <FormField id="termin-wiederholung-ende" label="Serie endet">
                    <Select
                        v-model="form.wiederholung.endeTyp"
                        input-id="termin-wiederholung-ende"
                        :options="recurrenceEndOptions"
                        option-label="label"
                        option-value="value"
                        fluid
                    />
                </FormField>

                <FormField v-if="form.wiederholung.endeTyp === 'date'" id="termin-wiederholung-ende-am" label="Enddatum" required>
                    <DatePicker
                        v-model="form.wiederholung.endeAm"
                        input-id="termin-wiederholung-ende-am"
                        :min-date="recurrenceMinDate"
                        :max-date="recurrenceMaxDate"
                        :manual-input="true"
                        date-format="dd.mm.yy"
                        placeholder="TT.MM.JJJJ"
                        show-icon
                        fluid
                    />
                </FormField>

                <FormField v-if="form.wiederholung.endeTyp === 'count'" id="termin-wiederholung-anzahl" label="Anzahl Termine" required>
                    <InputNumber
                        v-model="form.wiederholung.anzahl"
                        input-id="termin-wiederholung-anzahl"
                        :min="1"
                        :max-fraction-digits="0"
                        show-buttons
                        fluid
                    />
                </FormField>

                <Message v-if="recurrenceError" severity="error" :closable="false">
                    {{ recurrenceError }}
                </Message>
                <Message severity="info" :closable="false">
                    {{ describeTerminWiederholung(form.wiederholung, form.start) }}
                </Message>
            </div>
        </section>

        <FormField id="termin-info" label="Hinweise zu diesem Termin">
            <Textarea id="termin-info" v-model="form.info" rows="3" autoResize fluid />
        </FormField>
    </FormDialog>
</template>
