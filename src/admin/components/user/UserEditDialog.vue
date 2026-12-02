<script setup lang="ts">
import FormDialog from '@/admin/components/common/FormDialog.vue'
import FormField from '@/admin/components/common/FormField.vue'
import { useFormState } from '@/admin/composables/useFormState'
import { createUserEditForm, toUserUpdatePayload, validateUserEditForm } from '@/admin/forms/partnerForm'
import type { Partner, User, UserUpdatePayload } from '@/types'
import { computed, watch } from 'vue'

const props = defineProps<{
    user: User | null
    partners: Partner[]
    isSuperadmin: boolean
    saving: boolean
}>()

const visible = defineModel<boolean>('visible', { required: true })

const emit = defineEmits<{
    save: [payload: UserUpdatePayload]
}>()

const { form, errors, reset, submit } = useFormState(() => createUserEditForm(props.user), validateUserEditForm)

const partnerLabel = computed(() => {
    if (props.user?.partner_id == null) return 'Kein Partner'
    return `Partner-ID ${props.user.partner_id}`
})

watch(visible, (isOpen) => {
    if (isOpen) reset()
})

function onSubmit(): void {
    if (props.user && submit()) {
        emit('save', toUserUpdatePayload(form.value))
    }
}
</script>

<template>
    <FormDialog v-model:visible="visible" header="Nutzer bearbeiten" :saving="saving" @submit="onSubmit">
        <p class="m-0 text-muted-color">Benutzername: {{ user?.username }}</p>

        <div class="flex flex-col md:flex-row gap-4">
            <FormField id="user-edit-vorname" label="Vorname">
                <InputText id="user-edit-vorname" v-model.trim="form.vorname" autocomplete="given-name" fluid />
            </FormField>
            <FormField id="user-edit-nachname" label="Nachname">
                <InputText id="user-edit-nachname" v-model.trim="form.nachname" autocomplete="family-name" fluid />
            </FormField>
        </div>

        <FormField id="user-edit-email" label="E-Mail" required :error="errors.email">
            <InputText id="user-edit-email" v-model.trim="form.email" type="email" :invalid="!!errors.email" autocomplete="email" fluid />
        </FormField>

        <FormField v-if="isSuperadmin" id="user-edit-partner" label="Partner">
            <Select
                v-model="form.partner_id"
                input-id="user-edit-partner"
                :options="partners"
                option-label="name"
                option-value="id"
                placeholder="Kein Partner"
                show-clear
                filter
                fluid
            />
        </FormField>
        <FormField v-else id="user-edit-partner" label="Partner">
            <InputText id="user-edit-partner" :model-value="partnerLabel" disabled fluid />
        </FormField>

        <div class="flex items-center gap-3">
            <ToggleSwitch v-model="form.admin" input-id="user-edit-admin" />
            <label for="user-edit-admin">Partner-Admin</label>
        </div>
    </FormDialog>
</template>
