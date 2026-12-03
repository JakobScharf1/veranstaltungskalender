<script setup lang="ts">
import { useId } from 'vue'

const props = withDefaults(
    defineProps<{
        header: string
        saving?: boolean
        submitLabel?: string
        disableEnterSubmit?: boolean
    }>(),
    { saving: false, submitLabel: 'Speichern', disableEnterSubmit: false }
)

const visible = defineModel<boolean>('visible', { required: true })

const emit = defineEmits<{
    submit: []
}>()

const formId = useId()

function preventEnterSubmission(event: KeyboardEvent): void {
    if (!props.disableEnterSubmit || !(event.target instanceof HTMLInputElement)) return

    const target = event.target
    if (['button', 'checkbox', 'radio', 'reset', 'submit'].includes(target.type)) return
    if (target.closest('[role="combobox"]')) return

    event.preventDefault()
}
</script>

<template>
    <Dialog v-model:visible="visible" :header="header" modal :draggable="false" class="w-[40rem]" :breakpoints="{ '640px': '100vw' }">
        <form :id="formId" class="flex flex-col gap-5" novalidate @keydown.enter="preventEnterSubmission" @submit.prevent="emit('submit')">
            <slot />
        </form>

        <template #footer>
            <div class="flex pt-3">
                <Button class="mr-3" label="Abbrechen" icon="pi pi-times" text severity="secondary" @click="visible = false" />
                <Button type="submit" :form="formId" :label="submitLabel" icon="pi pi-check" :loading="saving" />
            </div>
        </template>
    </Dialog>
</template>
