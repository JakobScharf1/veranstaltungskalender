<script setup lang="ts">
import { useId, ref, watch, onBeforeUnmount } from 'vue'

withDefaults(defineProps<{
    titel: string
    /** Beschriftung des Anlegen-Buttons; ohne Angabe wird kein Button angezeigt. */
    createLabel?: string
    termineSelected?: boolean
    useSearch?: boolean
}>(), {
    useSearch: true,
})

const emit = defineEmits<{
    create: []
    search: [query: string]
}>()

const headingId = useId()

// ### SEARCH LOGIC ###
const searchQuery = ref("")
let timer: ReturnType<typeof setTimeout> | undefined
watch(searchQuery, () => {
    clearTimeout(timer)
    timer = setTimeout(() => emit("search", searchQuery.value), 1000)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
    <section class="card" :aria-labelledby="headingId">
        <header class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div class="flex flex-wrap items-center gap-3">
                <h1 :id="headingId" class="text-xl font-semibold m-0">{{ titel }}</h1>
                <slot name="title-actions" />
            </div>
            <div class="flex flex-wrap gap-3">
                <IconField v-if="useSearch">
                    <InputIcon class="pi pi-search"></InputIcon>
                    <InputText v-model="searchQuery" type="text" placeholder="Suchen" />
                </IconField>
                <Button v-if="createLabel" :label="createLabel" icon="pi pi-plus" @click="emit('create')" />
            </div>
        </header>
        <slot />
    </section>
</template>
