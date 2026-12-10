<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
    defineProps<{
        src: string
        srcFull?: string | null
        alt: string
        size?: number
    }>(),
    { size: 48 }
)

const visible = ref(false)
</script>

<template>
    <div
        class="image-preview group relative shrink-0"
        :style="{ width: `${props.size}px`, height: `${props.size}px` }"
    >
        <img :src="props.src" :alt="props.alt" class="h-full w-full rounded-md object-cover" loading="lazy" />
        <button
            type="button"
            class="cursor-pointer image-preview-action absolute inset-0 flex items-center justify-center rounded-md bg-black/50 text-white transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label="Bild in Großansicht öffnen"
            @click="visible = true"
        >
            <i class="pi pi-eye text-xl" aria-hidden="true" />
        </button>
    </div>

    <Dialog
        v-if="visible"
        v-model:visible="visible"
        header="Bildvorschau"
        modal
        :draggable="false"
        class="max-w-5xl"
        :breakpoints="{ '640px': '100vw' }"
    >
        <img :src="props.srcFull ?? props.src" :alt="props.alt" class="mx-auto max-w-full object-contain" />
    </Dialog>
</template>

<style scoped>
.image-preview-action {
    opacity: 0;
}

.image-preview-action:focus-visible {
    opacity: 1;
}

@media (hover: hover) {
    .image-preview:hover .image-preview-action {
        opacity: 1;
    }
}
</style>
