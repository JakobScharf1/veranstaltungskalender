<script setup lang="ts">
import FormDialog from '@/admin/components/common/FormDialog.vue'
import FormField from '@/admin/components/common/FormField.vue'
import { toEreignisOption } from '@/admin/config/options'
import { useFormState } from '@/admin/composables/useFormState'
import { createTerminForm, validateTerminForm } from '@/admin/forms/terminForm'
import { fetchAllResourceItems } from '@/services/api/resourceCollection'
import { terminService } from '@/services/terminService'
import { useEreignisseStore } from '@/store/ereignisse'
import type { Termin, TerminForm } from '@/types'
import { formatTerminRange } from '@/utils/date'
import { computed, onMounted, ref, watch } from 'vue'

const props = withDefaults(
    defineProps<{
        item: Termin | null
        saving: boolean
        /** Vorauswahl der Veranstaltung beim Anlegen */
        veranstaltungId?: number | null
    }>(),
    { veranstaltungId: null }
)

const visible = defineModel<boolean>('visible', { required: true })

/** Gibt den validierten Formularzustand zurück; das Payload hängt vom Modus (POST/PUT) ab. */
const emit = defineEmits<{
    save: [form: TerminForm]
}>()

const ereignisseStore = useEreignisseStore()
const ereignisOptions = computed(() => ereignisseStore.items.map(toEreignisOption))

const isEdit = computed(() => props.item !== null)
const showExistingTermine = computed(() => !isEdit.value && props.veranstaltungId !== null)
const existingTermine = ref<Termin[]>([])
const existingTermineLoading = ref(false)
const existingTermineError = ref<string | null>(null)
let existingTermineRequestId = 0

const { form, errors, reset, submit } = useFormState(
    () => createTerminForm(props.item, props.veranstaltungId),
    (terminForm) => validateTerminForm(terminForm, isEdit.value)
)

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
    if (isOpen) reset()
})

function onSubmit(): void {
    if (submit()) {
        emit('save', form.value)
    }
}
</script>

<template>
    <FormDialog v-model:visible="visible" :header="item ? 'Termin bearbeiten' : 'Termin anlegen'" :saving="saving" @submit="onSubmit">
        <FormField id="termin-veranstaltung" label="Veranstaltung" required :error="errors.veranstaltung">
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

            <small v-if="showExistingTermine && existingTermine.length === 0" class="text-gray-500">Noch keine Termine vorhanden.</small>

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
            <FormField class="md:flex-1" id="termin-start" label="Beginn" required :error="errors.start">
                <DatePicker
                    v-model="form.start"
                    input-id="termin-start"
                    :show-time="!form.allday"
                    :manual-input="true"
                    hour-format="24"
                    date-format="dd.mm.yy"
                    :placeholder="form.allday ? 'TT.MM.JJJJ' : 'TT.MM.JJJJ HH:mm'"
                    :pt="{ pcInputText: { root: { inputmode: 'text' } } }"
                    :invalid="!!errors.start"
                    show-icon
                    fluid
                />
            </FormField>

            <FormField class="md:flex-1" id="termin-ende" label="Ende" :error="errors.ende">
                <DatePicker
                    v-model="form.ende"
                    input-id="termin-ende"
                    :show-time="!form.allday"
                    :manual-input="true"
                    :min-date="form.start ?? undefined"
                    hour-format="24"
                    date-format="dd.mm.yy"
                    :placeholder="form.allday ? 'TT.MM.JJJJ' : 'TT.MM.JJJJ HH:mm'"
                    :pt="{ pcInputText: { root: { inputmode: 'text' } } }"
                    :invalid="!!errors.ende"
                    show-icon
                    :show-button-bar="!isEdit"
                    fluid
                />
            </FormField>
        </div>

        <FormField id="termin-info" label="Hinweise zu diesem Termin">
            <Textarea id="termin-info" v-model="form.info" rows="3" autoResize fluid />
        </FormField>
    </FormDialog>
</template>
