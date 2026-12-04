<script setup lang="ts">
defineProps<{
    bezeichnung: string
    website?: string | null
    facebook?: string | null
    instagram?: string | null
}>()
</script>

<template>
    <div
        v-if="website || facebook || instagram"
        class="flex items-center gap-1 mr-4"
        role="group"
        :aria-label="`Social-Media-Links für ${bezeichnung}`"
    >
        <a
            v-if="website"
            v-tooltip.top="'Website öffnen'"
            :href="website"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex p-2 items-center justify-center rounded-full border border-surface-300 text-color hover:bg-emphasis focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            :aria-label="`Website für ${bezeichnung} öffnen (neuer Tab)`"
        >
            <i class="pi pi-globe" aria-hidden="true" />
        </a>
        <a
            v-if="facebook"
            v-tooltip.top="'Facebook öffnen'"
            :href="facebook"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex p-2 items-center justify-center rounded-full border border-surface-300 text-color hover:bg-emphasis focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            :aria-label="`Facebook für ${bezeichnung} öffnen (neuer Tab)`"
        >
            <i class="pi pi-facebook" aria-hidden="true" />
        </a>
        <a
            v-if="instagram"
            v-tooltip.top="'Instagram öffnen'"
            :href="instagram"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex p-2 items-center justify-center rounded-full border border-surface-300 text-color hover:bg-emphasis focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            :aria-label="`Instagram für ${bezeichnung} öffnen (neuer Tab)`"
        >
            <i class="pi pi-instagram" aria-hidden="true" />
        </a>
    </div>
</template>
