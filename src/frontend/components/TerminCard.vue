<template>
    <Card
        :pt="{
            root: {
                class: 'flex flex-col overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.08)] transition-[box-shadow,transform] duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(0,0,0,0.13)]'
            },
            body: { class: 'flex flex-1 flex-col' },
            content: { class: 'flex-1' }
        }"
    >
        <template #content>
            <div class="flex flex-col gap-[0.65rem]">
                <div class="flex flex-col justify-between gap-3 md:flex-row">
                    <span class="inline-block text-[0.7rem] font-bold uppercase tracking-[0.08em] text-primary">
                        {{ item.veranstaltung.kategorie?.map((kategorie) => kategorie.name).join(', ') }}
                    </span>
                    <span v-if="showDate" class="w-fit rounded-2xl bg-emphasis px-3 py-1 text-[0.9rem] font-bold text-color whitespace-pre">
                        {{ formatTerminRange(item) }}
                    </span>
                </div>
                <h4 class="m-0 text-[1.15rem] font-bold leading-[1.3] text-color max-[560px]:text-base">{{ item.veranstaltung.titel }}</h4>
                <p class="m-0 text-[0.82rem] text-muted-color">📍 {{ item.veranstaltung.ort.bezeichnung }}, {{ item.veranstaltung.ort.adresse.ort }}</p>
                <p class="m-0 line-clamp-3 text-[0.9rem] leading-[1.6]">{{ item.veranstaltung.info }}</p>
            </div>
        </template>

        <template #footer>
            <Button as="router-link" :to="detailLink" label="Mehr erfahren" severity="secondary" class="w-full" :aria-label="`Mehr erfahren: ${item.veranstaltung.titel}`" />
        </template>
    </Card>
</template>

<script setup lang="ts">
import type { Termin } from '@/types'
import { formatTerminRange } from '@/utils/date'
import { toUrlFriendly } from '@/utils/url'
import { computed } from 'vue'

const props = withDefaults(
    defineProps<{
        item: Termin
        /** Datum anzeigen (in der Kalender-Tagesansicht überflüssig) */
        showDate?: boolean
    }>(),
    { showDate: false }
)

const detailLink = computed(() => `/termin/${props.item.id}/${toUrlFriendly(props.item.veranstaltung.titel) || 'termin'}`)
</script>
