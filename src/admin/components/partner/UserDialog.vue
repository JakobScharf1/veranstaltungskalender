<script setup lang="ts">
import FormDialog from '@/admin/components/common/FormDialog.vue'
import FormField from '@/admin/components/common/FormField.vue'
import { useFormState } from '@/admin/composables/useFormState'
import { createUserForm, toUserPayload, validateUserForm } from '@/admin/forms/partnerForm'
import { MIN_PASSWORT_LAENGE } from '@/admin/forms/validation'
import type { Partner, UserCreatePayload } from '@/types'
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
    partner: Partner | null
    partners?: Partner[]
    saving: boolean
}>(), {
    partners: () => []
})

const visible = defineModel<boolean>('visible', { required: true })

const emit = defineEmits<{
    save: [payload: UserCreatePayload]
}>()

const { form, errors, reset, submit } = useFormState(createUserForm, validateUserForm)
const selectedPartnerIds = ref<number[]>(props.partner ? [props.partner.id] : [])
const partnerError = ref('')

watch(visible, (isOpen) => {
    if (!isOpen) return

    reset()
    selectedPartnerIds.value = props.partner ? [props.partner.id] : []
    partnerError.value = ''
})

watch(selectedPartnerIds, (partnerIds) => {
    if (partnerIds.length > 0) partnerError.value = ''
})

function onSubmit(): void {
    if (selectedPartnerIds.value.length === 0) {
        partnerError.value = 'Bitte mindestens einen Partner auswählen.'
        return
    }

    partnerError.value = ''
    if (submit()) {
        emit('save', toUserPayload(form.value, selectedPartnerIds.value))
    }
}
</script>

<template>
    <FormDialog
        v-model:visible="visible"
        :header="partner ? `Benutzer für ${partner.name} anlegen` : 'Nutzer hinzufügen'"
        submit-label="Anlegen"
        :saving="saving"
        @submit="onSubmit"
    >
        <FormField id="user-partner" label="Partner" required :error="partnerError">
            <MultiSelect
                v-model="selectedPartnerIds"
                input-id="user-partner"
                :options="partners"
                option-label="name"
                option-value="id"
                :invalid="!!partnerError"
                display="chip"
                filter
                placeholder="Partner auswählen"
                fluid
            />
        </FormField>

        <div class="flex flex-col md:flex-row gap-4">
            <FormField id="user-vorname" label="Vorname">
                <InputText id="user-vorname" v-model.trim="form.vorname" autocomplete="off" fluid />
            </FormField>
            <FormField id="user-nachname" label="Nachname">
                <InputText id="user-nachname" v-model.trim="form.nachname" autocomplete="off" fluid />
            </FormField>
        </div>

        <FormField id="user-username" label="Benutzername" required :error="errors.username">
            <InputText id="user-username" v-model.trim="form.username" :invalid="!!errors.username" autocomplete="off" autocapitalize="none" fluid />
        </FormField>

        <FormField id="user-email" label="E-Mail" required :error="errors.email">
            <InputText id="user-email" v-model.trim="form.email" type="email" :invalid="!!errors.email" autocomplete="off" fluid />
        </FormField>

        <FormField id="user-password" label="Passwort" required :error="errors.password" :hint="`Mindestens ${MIN_PASSWORT_LAENGE} Zeichen`">
            <Password v-model="form.password" input-id="user-password" :invalid="!!errors.password" :feedback="false" toggle-mask autocomplete="new-password" fluid />
        </FormField>

        <div class="flex items-center gap-3">
            <ToggleSwitch v-model="form.admin" input-id="user-admin" />
            <label for="user-admin">Administrator</label>
        </div>
    </FormDialog>
</template>
