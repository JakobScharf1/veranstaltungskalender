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
    isSuperadminUser: boolean
    saving: boolean
}>()

const visible = defineModel<boolean>('visible', { required: true })

const emit = defineEmits<{
    save: [payload: UserUpdatePayload]
}>()

const { form, errors, reset, submit } = useFormState(() => createUserEditForm(props.user), validateUserEditForm)
const partnerOptions = computed(() => {
    const options = props.partners.map(({ id, name }) => ({ id, name }))
    const knownPartnerIds = new Set(options.map((partner) => partner.id))

    for (const partnerId of form.value.partner_ids) {
        if (!knownPartnerIds.has(partnerId)) {
            options.push({ id: partnerId, name: `Partner #${partnerId}` })
        }
    }

    return options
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

        <FormField id="user-edit-partner" label="Partner">
            <MultiSelect
                v-model="form.partner_ids"
                input-id="user-edit-partner"
                :options="partnerOptions"
                option-label="name"
                option-value="id"
                :disabled="!isSuperadmin"
                display="chip"
                filter
                placeholder="Partner auswählen"
                fluid
            />
        </FormField>

        <p v-if="isSuperadminUser" class="m-0 font-medium">Superadmin</p>
        <div v-else class="flex items-center gap-3">
            <ToggleSwitch v-model="form.admin" input-id="user-edit-admin" />
            <label for="user-edit-admin">Administrator</label>
        </div>
    </FormDialog>
</template>
