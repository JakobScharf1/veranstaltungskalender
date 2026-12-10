<script setup lang="ts">
import BildVorschau from '@/admin/components/common/BildVorschau.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024

const props = defineProps<{
    pictureUrl?: string | null
    thumbnailUrl?: string | null
}>()

const picture = defineModel<File | null>({ required: true })
const deletePicture = defineModel<boolean>('deletePicture', { default: false })
const previewObjectUrl = ref<string | null>(null)
const errorMessage = ref('')
const hasExistingPicture = computed(() => Boolean(props.pictureUrl || props.thumbnailUrl))
const previewUrl = computed(() => {
    if (picture.value) return previewObjectUrl.value
    if (deletePicture.value) return null
    return props.thumbnailUrl ?? props.pictureUrl ?? null
})
const fullPreviewUrl = computed(() => previewObjectUrl.value ?? props.pictureUrl ?? props.thumbnailUrl ?? null)

watch(picture, (file) => {
    if (previewObjectUrl.value) {
        URL.revokeObjectURL(previewObjectUrl.value)
    }

    previewObjectUrl.value = file ? URL.createObjectURL(file) : null
})

onBeforeUnmount(() => {
    if (previewObjectUrl.value) {
        URL.revokeObjectURL(previewObjectUrl.value)
    }
})

function onSelect(event: { files: File[] }): void {
    const selectedFile = event.files[0]
    if (!selectedFile) return

    if (!selectedFile.type.startsWith('image/')) {
        picture.value = null
        errorMessage.value = 'Bitte eine Bilddatei auswählen.'
        return
    }

    if (selectedFile.size >= MAX_FILE_SIZE_BYTES) {
        picture.value = null
        errorMessage.value = 'Das Bild muss kleiner als 50 MB sein.'
        return
    }

    errorMessage.value = ''
    if (hasExistingPicture.value) deletePicture.value = true
    picture.value = selectedFile
}

function clearPicture(): void {
    picture.value = null
    errorMessage.value = ''
}

function removePicture(): void {
    if (picture.value) {
        clearPicture()
        return
    }

    if (hasExistingPicture.value) {
        deletePicture.value = true
    }
}
</script>

<template>
    <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-3 md:flex-row">
            <div class="flex flex-wrap items-center gap-3">
                <BildVorschau v-if="previewUrl" :src="previewUrl" :src-full="fullPreviewUrl" alt="Vorschau des Veranstaltungsbilds" :size="64" />
                <div v-else class="flex h-16 w-16 items-center justify-center rounded-md bg-emphasis text-muted-color" aria-hidden="true">
                    <i class="pi pi-image text-xl" />
                </div>

                <div class="flex flex-col items-start gap-2">
                    <FileUpload auto mode="basic" accept="image/*" :multiple="false" :file-limit="1" choose-label="Bild auswählen" choose-icon="pi pi-image" :choose-button-props="{ severity: 'secondary', outlined: true }" @select="onSelect" />
                    <small v-if="picture" class="text-muted-color">{{ picture.name }}</small>
                    <small v-else class="text-muted-color">Bilddatei, maximal 50 MB</small>
                </div>
            </div>

            <div class="flex flex-col items-start gap-2 mt-2">
                <small v-if="errorMessage" class="text-red-500" role="alert">{{ errorMessage }}</small>
                <Button
                    v-if="picture || (hasExistingPicture && !deletePicture)"
                    label="Bild entfernen"
                    icon="pi pi-times"
                    text
                    severity="danger"
                    size="small"
                    class="self-start"
                    @click="removePicture"
                />
            </div>
        </div>

        <small v-if="deletePicture && !picture" class="text-muted-color" role="status">Das Bild wird beim Speichern gelöscht.</small>
    </div>
</template>
