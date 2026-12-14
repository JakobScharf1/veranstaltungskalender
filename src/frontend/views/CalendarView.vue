<template>
    <div class="kalender-wrapper">

        <!-- Navigation -->
        <div class="kalender-header">
            <Button icon="fa-solid fa-chevron-left" text rounded aria-label="Vorheriger Monat" @click="prevMonth" />
            <h2 class="kalender-monat" aria-live="polite">{{ monatLabel }}</h2>
            <Button icon="fa-solid fa-chevron-right" text rounded aria-label="Nächster Monat" @click="nextMonth" />
        </div>

        <div v-if="monthLoading" class="loading-state" role="status">
            <ProgressSpinner />
            <p>Daten werden geladen...</p>
        </div>
        <Message v-else-if="monthError" severity="error" :closable="false">
            Die Kalenderdaten konnten nicht geladen werden.
        </Message>

        <!-- Wochentag-Header -->
        <div v-else class="kalender-grid">
            <div v-for="tag in wochentage" :key="tag" class="kalender-wochentag">
                {{ tag }}
            </div>

            <!-- Leere Felder vor dem 1. des Monats -->
            <div v-for="n in firstDayOffset" :key="'empty-' + n" class="kalender-tag leer"></div>

            <!-- Tage -->
            <div
                v-for="tag in tageImMonat"
                :key="tag"
                class="kalender-tag"
                :class="{
                    heute: isHeute(tag),
                    'hat-events': getCount(tag) > 0
                }"
                :role="getCount(tag) > 0 ? 'button' : undefined"
                :tabindex="getCount(tag) > 0 ? 0 : undefined"
                :aria-label="getCount(tag) > 0 ? `${tag}. - ${getCount(tag)} Termine anzeigen` : undefined"
                @click="getCount(tag) > 0 && openDay(tag)"
                @keydown.enter.prevent="getCount(tag) > 0 && openDay(tag)"
                @keydown.space.prevent="getCount(tag) > 0 && openDay(tag)"
            >
                <span class="tag-nummer">{{ tag }}</span>
                <div v-if="getCount(tag) > 0" class="event-dots" :aria-label="`${getCount(tag)} Termine`">
                    <span v-for="index in Math.min(getCount(tag), 3)" :key="index" class="event-dot"></span>
                    <span v-if="getCount(tag) > 3" class="event-mehr">+{{ getCount(tag) - 3 }}</span>
                </div>
            </div>
        </div>
    </div>

    <!-- Detail Drawer für einen Tag -->
    <Drawer v-model:visible="drawerVisible" :header="drawerHeader" position="right" class="calendar-day-drawer">
        <div v-if="dayLoading" class="loading-state" role="status">
            <ProgressSpinner />
            <p>Termine werden geladen...</p>
        </div>
        <Message v-else-if="dayError" severity="error" :closable="false">
            Die Termine für diesen Tag konnten nicht geladen werden.
        </Message>
        <p v-else-if="selectedEvents.length === 0" class="text-center py-4">Für diesen Tag sind keine Termine vorhanden.</p>
        <div v-else class="drawer-events">
            <TerminCard v-for="event in selectedEvents" :key="event.id" :item="event" />
        </div>
    </Drawer>
</template>

<script setup lang="ts">
import TerminCard from '@/frontend/components/TerminCard.vue'
import { terminService } from '@/services/terminService'
import type { Termin } from '@/types'
import { toApiDateTime, toDateKey } from '@/utils/date'
import { computed, ref, watch } from 'vue'

const monthLoading = ref(true)
const monthError = ref(false)
const dayCounts = ref<Record<string, number>>({})
const heute = new Date()
const currentYear = ref(heute.getFullYear())
const currentMonth = ref(heute.getMonth()) // 0-basiert

const drawerVisible = ref(false)
const selectedEvents = ref<Termin[]>([])
const selectedDay = ref<string | null>(null)
const dayLoading = ref(false)
const dayError = ref(false)
let monthRequestId = 0
let dayRequestId = 0

const wochentage = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

const monatLabel = computed(() => {
    return new Date(currentYear.value, currentMonth.value, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
})

const tageImMonat = computed(() => {
    return new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
})

// Montag = 0 Offset
const firstDayOffset = computed(() => {
    const day = new Date(currentYear.value, currentMonth.value, 1).getDay()
    return day === 0 ? 6 : day - 1
})

const drawerHeader = computed(() => {
    if (!selectedDay.value) return ''
    return new Date(`${selectedDay.value}T00:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
})

function getCount(day: number): number {
    const dateKey = toDateKey(new Date(currentYear.value, currentMonth.value, day))
    return dayCounts.value[dateKey] ?? 0
}

function isHeute(day: number): boolean {
    return day === heute.getDate() && currentMonth.value === heute.getMonth() && currentYear.value === heute.getFullYear()
}

function prevMonth() {
    closeDayDrawer()
    if (currentMonth.value === 0) {
        currentMonth.value = 11
        currentYear.value--
    } else {
        currentMonth.value--
    }
}

function nextMonth() {
    closeDayDrawer()
    if (currentMonth.value === 11) {
        currentMonth.value = 0
        currentYear.value++
    } else {
        currentMonth.value++
    }
}

function closeDayDrawer(): void {
    dayRequestId++
    drawerVisible.value = false
    selectedDay.value = null
    selectedEvents.value = []
    dayLoading.value = false
    dayError.value = false
}

async function openDay(day: number): Promise<void> {
    const date = new Date(currentYear.value, currentMonth.value, day)
    const dateKey = toDateKey(date)
    const requestId = ++dayRequestId
    selectedDay.value = dateKey
    selectedEvents.value = []
    dayError.value = false
    dayLoading.value = true
    drawerVisible.value = true

    const start = toApiDateTime(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0))
    const ende = toApiDateTime(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59))
    try {
        const response = await terminService.getTermineUnpaged({ start, ende })
        if (requestId === dayRequestId) selectedEvents.value = response.data
    } catch {
        if (requestId === dayRequestId) dayError.value = true
    } finally {
        if (requestId === dayRequestId) dayLoading.value = false
    }
}

async function loadDayCounts(): Promise<void> {
    const requestId = ++monthRequestId
    const from = toDateKey(new Date(currentYear.value, currentMonth.value, 1))
    const to = toDateKey(new Date(currentYear.value, currentMonth.value + 1, 0))
    monthLoading.value = true
    monthError.value = false

    try {
        const response = await terminService.getTerminCountsByDay(from, to)
        if (requestId !== monthRequestId) return

        dayCounts.value = Object.fromEntries(response.data.map(({ date, count }) => [date, count]))
    } catch {
        if (requestId === monthRequestId) {
            dayCounts.value = {}
            monthError.value = true
        }
    } finally {
        if (requestId === monthRequestId) monthLoading.value = false
    }
}

watch([currentYear, currentMonth], () => {
    void loadDayCounts()
}, { immediate: true })
</script>

<style scoped>
.kalender-wrapper {
    background: var(--p-content-background);
    border: 1px solid var(--p-content-border-color);
    border-radius: 12px;
    padding: 1.5rem;
    max-width: 900px;
    margin: 0 auto;
}

.kalender-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1.5rem;
}

.kalender-monat {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 600;
}

.kalender-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.4rem;
}

.kalender-wochentag {
    text-align: center;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--p-text-muted-color);
    padding-bottom: 0.5rem;
}

.kalender-tag {
    min-height: 5rem;
    border-radius: 8px;
    padding: 0.4rem 0.5rem;
    border: 1px solid transparent;
    transition:
        background 0.15s,
        border-color 0.15s;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.kalender-tag.leer {
    background: transparent;
    border: none;
}

.kalender-tag.hat-events {
    background: var(--p-content-hover-background);
    border-color: var(--p-content-border-color);
    cursor: pointer;
}

.kalender-tag.hat-events:hover {
    border-color: var(--p-primary-color);
}

.kalender-tag.heute .tag-nummer {
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color);
    border-radius: 50%;
    width: 1.6rem;
    height: 1.6rem;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
}

.tag-nummer {
    font-size: 0.85rem;
    font-weight: 500;
    width: 1.6rem;
    height: 1.6rem;
    display: flex;
    align-items: center;
    justify-content: center;
}

.event-dots {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    align-items: center;
}

.event-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--p-primary-color);
    opacity: 0.8;
}

.event-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.1rem 0.3rem;
    border-radius: 999px;
    background: var(--p-primary-color);
    color: var(--p-primary-contrast-color);
    font-size: 0.55rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.03em;
}

.event-mehr {
    font-size: 0.65rem;
    color: var(--p-text-muted-color);
}

/* Drawer */
.drawer-events {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.drawer-event-card {
    border: 1px solid var(--p-content-border-color);
    border-radius: 10px;
    overflow: hidden;
}

.drawer-event-img {
    width: 100%;
    height: 8rem;
    object-fit: cover;
}

.drawer-event-body {
    padding: 0.85rem;
}

.drawer-event-titel {
    margin: 0.25rem 0 0.5rem;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
}

.drawer-event-meta {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    font-size: 0.82rem;
    color: var(--p-text-muted-color);
    margin-bottom: 0.75rem;
}

.drawer-event-meta i {
    margin-right: 0.4rem;
}

.drawer-event-beschreibung {
    font-size: 0.85rem;
    line-height: 1.5;
    margin-bottom: 0.75rem;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
</style>

<style>
.p-drawer.calendar-day-drawer {
    width: 100vw !important;
}

@media (min-width: 992px) {
    .p-drawer.calendar-day-drawer {
        width: clamp(20rem, 30vw, 40rem) !important;
    }
}
</style>
