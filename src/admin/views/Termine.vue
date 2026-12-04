<script setup lang="ts">
import { RotateCwFadingClock } from '@lucide/vue'
import AdminListCard from '@/admin/components/common/AdminListCard.vue'
import RowActions from '@/admin/components/common/RowActions.vue'
import TerminDialog from '@/admin/components/termin/TerminDialog.vue'
import { tableDefaults } from '@/admin/config/table'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import { terminService } from '@/services/terminService'
import { ereignisService } from '@/services/ereignisService'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { useEditDialog } from '@/admin/composables/useEditDialog'
import { toTerminCreatePayload, toTerminUpdatePayload } from '@/admin/forms/terminForm'
import { toTerminSerieCreatePayload } from '@/admin/forms/terminSeries'
import type { Ereignis, ResourceCollectionMeta, Termin, TerminSavePayload, TerminSerie } from '@/types'
import { formatTerminRange } from '@/utils/date'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const { run, confirmDelete } = useAdminFeedback()
const { visible, selected, saving, openCreate, openEdit, save } = useEditDialog<Termin>()

const veranstaltung = ref<Ereignis | null>(null)
const termine = ref<Termin[]>([])
const loading = ref(false)
const selectedTermine = ref<Termin[]>([])
const selectedSerie = ref<TerminSerie | null>(null)
const searchQuery = ref('')
const rows = ref(DEFAULT_PAGE_SIZE)
const meta = ref<ResourceCollectionMeta>({
    current_page: 1,
    from: null,
    last_page: 1,
    per_page: DEFAULT_PAGE_SIZE,
    to: null,
    total: 0
})
const requestId = ref(0)
const eventRequestId = ref(0)

const veranstaltungId = computed(() => {
    const rawId = route.query.veranstaltung
    if (typeof rawId !== 'string') return null

    const id = Number(rawId)
    return Number.isSafeInteger(id) && id > 0 ? id : null
})
const first = computed(() => {
    const firstRecord = meta.value.from ?? (meta.value.current_page - 1) * meta.value.per_page + 1
    return Math.max(firstRecord - 1, 0)
})
const rowsPerPageOptions = computed(() => getPageSizeOptions(rows.value))
const externalLinks = computed(() => {
    const event = veranstaltung.value
    if (!event) return []

    return [
        { label: 'Website', href: event.web, icon: 'pi pi-globe' },
        { label: 'Instagram', href: event.insta, icon: 'pi pi-instagram' },
        { label: 'Facebook', href: event.facebook, icon: 'pi pi-facebook' }
    ].filter((link): link is { label: string; href: string; icon: string } => typeof link.href === 'string' && link.href.length > 0)
})

async function loadTermine(page = 1, perPage = rows.value): Promise<void> {
    const eventId = veranstaltungId.value
    if (eventId === null) return

    const currentRequestId = ++requestId.value
    loading.value = true
    try {
        const response = await terminService.getTermine({
            veranstaltung: eventId,
            titel: searchQuery.value.trim() || undefined,
            page,
            per_page: perPage
        })
        if (currentRequestId !== requestId.value) return

        termine.value = response.data
        meta.value = response.meta
        rows.value = response.meta.per_page
    } finally {
        if (currentRequestId === requestId.value) loading.value = false
    }
}

watch(
    veranstaltungId,
    (eventId) => {
        const currentEventRequestId = ++eventRequestId.value
        requestId.value += 1
        loading.value = false
        selectedTermine.value = []
        termine.value = []
        veranstaltung.value = null
        searchQuery.value = ''

        if (eventId === null) {
            void router.replace({ name: 'veranstaltungen' })
            return
        }

        void run(async () => {
            const [event] = await Promise.all([
                ereignisService.getEreignisById(eventId),
                loadTermine()
            ])
            if (currentEventRequestId === eventRequestId.value) veranstaltung.value = event
        })
    },
    { immediate: true }
)

watch(
    () => route.query.refresh,
    () => {
        if (veranstaltungId.value !== null) void run(() => loadTermine(1))
    }
)

function terminBezeichnung(termin: Termin): string {
    return formatTerminRange(termin)
}

function openCreateTermin(): void {
    selectedSerie.value = null
    openCreate()
}

function openEditTermin(termin: Termin): void {
    selectedSerie.value = null
    openEdit(termin)
}

function openEditTerminSerie(termin: Termin): void {
    const serieId = termin.serie_id
    if (serieId === null || serieId === undefined) return

    void run(async () => {
        const serie = await terminService.getSerieById(serieId)
        selected.value = null
        selectedSerie.value = serie
        visible.value = true
    })
}

function onSave({ form, isSerie, serieId, serieExdates }: TerminSavePayload): void {
    const item = selected.value
    let action: () => Promise<void>
    if (isSerie && serieId !== null) {
        action = () => terminService.updateSerie(serieId, toTerminSerieCreatePayload(form, serieExdates))
    } else if (isSerie) {
        action = () => terminService.createSerie(toTerminSerieCreatePayload(form))
    } else if (item) {
        action = () => terminService.updateTermin(item.id, toTerminUpdatePayload(item.id, form))
    } else {
        action = () => terminService.createTermin(toTerminCreatePayload(form))
    }

    const successMessage = isSerie ? 'Terminserie wurde gespeichert.' : 'Termin wurde gespeichert.'
    void save(() => run(async () => {
        await action()
        const page = item || selectedSerie.value ? meta.value.current_page : 1
        await loadTermine(page)
    }, successMessage))
}

function onDelete(termin: Termin): void {
    confirmDelete(
        `Möchtest du den Termin „${terminBezeichnung(termin)}" wirklich löschen?`,
        () => removeTermine([termin.id]),
        'Termin wurde gelöscht.'
    )
}

function onDeleteSelected(): void {
    const ids = selectedTermine.value.map((termin) => termin.id)
    if (ids.length === 0) return

    confirmDelete(
        `Möchtest du die ${ids.length} ausgewählten Termine wirklich löschen?`,
        () => removeTermine(ids),
        'Termine wurden gelöscht.'
    )
}

async function removeTermine(ids: number[]): Promise<void> {
    await terminService.deleteTermine(ids)
    selectedTermine.value = []

    const removesCurrentPage = ids.length >= termine.value.length
    const page = removesCurrentPage && meta.value.current_page > 1
        ? meta.value.current_page - 1
        : meta.value.current_page
    await loadTermine(page)
}

function searchTermine(query: string): void {
    searchQuery.value = query
    void run(() => loadTermine())
}

function loadPage(firstRow: number, perPage: number): void {
    rows.value = perPage
    void run(() => loadTermine(Math.floor(firstRow / perPage) + 1, perPage))
}
</script>

<template>
    <AdminListCard
        :key="veranstaltungId ?? 'no-event'"
        :titel="veranstaltung?.titel ?? 'Veranstaltungstermine'"
        create-label="Neuer Termin"
        :termine-selected="selectedTermine.length > 0"
        @create="openCreateTermin"
        @search="searchTermine"
    >
        <template #title-actions>
            <div v-if="externalLinks.length" class="flex flex-wrap items-center gap-1" aria-label="Externe Links zur Veranstaltung">
                <a
                    v-for="link in externalLinks"
                    :key="link.label"
                    :href="link.href"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 rounded-md border border-surface-300 px-2 py-1 text-sm text-color hover:bg-emphasis focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    :aria-label="`${link.label} öffnen (neuer Tab)`"
                >
                    <i :class="link.icon" aria-hidden="true" />
                    {{ link.label }}
                </a>
            </div>
        </template>

        <div class="mb-4">
            <RouterLink
                :to="{ name: 'veranstaltungen' }"
                class="inline-flex items-center gap-2 text-primary hover:underline"
            >
                <i class="pi pi-arrow-left" aria-hidden="true" />
                Zurück zu Veranstaltungen
            </RouterLink>
        </div>

        <Toolbar v-if="selectedTermine.length" class="mb-4">
            <template #start>
                <span class="font-medium">{{ selectedTermine.length }} ausgewählt</span>
            </template>
            <template #end>
                <Button label="Auswahl löschen" icon="pi pi-trash" severity="danger" outlined @click="onDeleteSelected" />
            </template>
        </Toolbar>

        <DataTable
            v-model:selection="selectedTermine"
            :value="termine"
            :loading="loading"
            :lazy="true"
            :paginator="true"
            :data-key="tableDefaults.dataKey"
            :first="first"
            :rows="rows"
            :rows-per-page-options="rowsPerPageOptions"
            :total-records="meta.total"
            :paginator-template="tableDefaults.paginatorTemplate"
            :current-page-report-template="tableDefaults.currentPageReportTemplate"
            scrollable
            striped-rows
            @page="loadPage($event.first, $event.rows)"
        >
            <template #empty>Für diese Veranstaltung sind keine Termine vorhanden.</template>

            <Column selection-mode="multiple" />

            <Column header="Datum">
                <template #body="{ data }: { data: Termin }">
                    {{ formatTerminRange(data) }}
                </template>
            </Column>

            <Column header="Hinweise">
                <template #body="{ data }: { data: Termin }">
                    <span class="whitespace-pre-line">{{ data.info || '-' }}</span>
                </template>
            </Column>

            <Column class="w-0 whitespace-nowrap">
                <template #header><span class="sr-only">Aktionen</span></template>
                <template #body="{ data }: { data: Termin }">
                    <RowActions :bezeichnung="terminBezeichnung(data)" @edit="openEditTermin(data)" @delete="onDelete(data)">
                        <Button
                            v-if="data.serie_id !== null && data.serie_id !== undefined"
                            v-tooltip.top="data.modified_from_series ? 'Terminserie bearbeiten (dieser Termin wurde individuell geändert)' : 'Terminserie bearbeiten'"
                            outlined
                            rounded
                            severity="primary"
                            :aria-label="`${terminBezeichnung(data)}: Terminserie bearbeiten`"
                            @click="openEditTerminSerie(data)"
                        >
                            <RotateCwFadingClock :size="16" aria-hidden="true" />
                        </Button>
                    </RowActions>
                </template>
            </Column>
        </DataTable>
    </AdminListCard>

    <TerminDialog
        v-model:visible="visible"
        :item="selected"
        :serie="selectedSerie"
        :saving="saving"
        :veranstaltung-id="veranstaltungId"
        :show-veranstaltung="false"
        @save="onSave"
    />
</template>
