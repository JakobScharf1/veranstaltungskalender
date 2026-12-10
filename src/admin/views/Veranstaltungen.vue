<script setup lang="ts">
import AdminListCard from '@/admin/components/common/AdminListCard.vue'
import BildVorschau from '@/admin/components/common/BildVorschau.vue'
import RowActions from '@/admin/components/common/RowActions.vue'
import EreignisDialog from '@/admin/components/ereignis/EreignisDialog.vue'
import TerminDialog from '@/admin/components/termin/TerminDialog.vue'
import { desktopOnlyColumn, tableDefaults } from '@/admin/config/table'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { useEditDialog } from '@/admin/composables/useEditDialog'
import { toTerminCreatePayload } from '@/admin/forms/terminForm'
import { toTerminSerieCreatePayload } from '@/admin/forms/terminSeries'
import { ereignisService } from '@/services/ereignisService'
import { useEreignisseStore } from '@/store/ereignisse'
import { useTermineStore } from '@/store/termine'
import type { Ereignis, EreignisPayload, TerminSavePayload } from '@/types'
import type { DataTableRowClickEvent } from 'primevue/datatable'
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const ereignisseStore = useEreignisseStore()
const termineStore = useTermineStore()
const router = useRouter()
const { run, confirmDelete } = useAdminFeedback()

const {
    visible: ereignisDialogVisible,
    selected: selectedEreignis,
    saving: ereignisSaving,
    openCreate: openCreateEreignis,
    openEdit: openEditEreignis,
    save: saveEreignis
} = useEditDialog<Ereignis>()

// Schnellzugriff: Termin direkt aus der Veranstaltung heraus anlegen
const { visible: terminDialogVisible, selected: terminEreignis, saving: terminSaving, openEdit: openTerminFuer, save: saveTermin } = useEditDialog<Ereignis>()

onMounted(() => {
    void run(() => ereignisseStore.load(true))
})

function onSaveEreignis(payload: EreignisPayload, picture: File | null, deletePicture: boolean): void {
    const item = selectedEreignis.value

    void saveEreignis(async () => {
        let createdEventId: number | null = null
        const saved = await run(async () => {
            if (item) {
                await ereignisseStore.update(item.id, payload)
            } else {
                createdEventId = await ereignisseStore.create(payload)
            }
        }, 'Veranstaltung wurde gespeichert.')

        if (saved && (picture || deletePicture)) {
            const eventId = item?.id ?? createdEventId
            if (eventId !== null && eventId !== undefined) {
                const updatePicture = picture
                    ? () => ereignisService.uploadBild(eventId, picture)
                    : () => ereignisService.deleteBild(eventId)
                const successMessage = picture ? 'Bild wurde hochgeladen.' : 'Bild wurde gelöscht.'
                const updated = await run(updatePicture, successMessage)
                if (updated) await run(() => ereignisseStore.load(true))
                else if (deletePicture && !picture) return false
            }
        }

        if (saved && createdEventId !== null) {
            await router.push({ name: 'termine', query: { veranstaltung: String(createdEventId) } })
        }

        return saved
    })
}

function searchEreignisse(query: string): void {
    void ereignisseStore.search(query)
}

function onDeleteEreignis(item: Ereignis): void {
    confirmDelete(`Möchtest du die Veranstaltung „${item.titel}" wirklich löschen?`, () => ereignisseStore.remove(item.id), 'Veranstaltung wurde gelöscht.')
}

function onRowClick(event: DataTableRowClickEvent<Ereignis>): void {
    const target = event.originalEvent.target
    if (target instanceof Element && target.closest('button, a, [role="button"]')) return

    void router.push({ name: 'termine', query: { veranstaltung: String(event.data.id) } })
}

function rowClass(): string {
    return 'cursor-pointer'
}

function onSaveTermin({ form, isSerie }: TerminSavePayload): void {
    const action = isSerie
        ? () => termineStore.createSerie(toTerminSerieCreatePayload(form))
        : () => termineStore.create(toTerminCreatePayload(form))
    const successMessage = isSerie ? 'Terminserie wurde angelegt.' : 'Termin wurde angelegt.'

    void saveTermin(async () => {
        const saved = await run(action, successMessage)
        if (saved) {
            const eventId = terminEreignis.value?.id
            if (eventId !== undefined) {
                await router.push({ name: 'termine', query: { veranstaltung: String(eventId) } })
            }
        }
        return saved
    })
}
</script>

<template>
    <AdminListCard titel="Veranstaltungen" create-label="Neue Veranstaltung" @create="openCreateEreignis" @search="searchEreignisse">
        <DataTable
            v-bind="tableDefaults"
            :value="ereignisseStore.items"
            :loading="ereignisseStore.loading"
            :lazy="true"
            :first="ereignisseStore.first"
            :rows="ereignisseStore.rows"
            :rows-per-page-options="ereignisseStore.rowsPerPageOptions"
            :total-records="ereignisseStore.totalRecords"
            @page="run(() => ereignisseStore.loadPage($event.first, $event.rows))"
            @row-click="onRowClick"
            :row-class="rowClass"
        >
            <template #empty>Keine Veranstaltungen vorhanden.</template>

            <Column header="Bild" class="w-20">
                <template #body="{ data }: { data: Ereignis }">
                    <BildVorschau
                        v-if="data.thumbnail_url && data.picture_url"
                        :src="data.thumbnail_url"
                        :src-full="data.picture_url"
                        :alt="`Bild von ${data.titel}`"
                    />
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>

            <Column header="Titel">
                <template #body="{ data }: { data: Ereignis }">
                    <RouterLink
                        :to="{ name: 'termine', query: { veranstaltung: String(data.id) } }"
                        class="font-medium text-primary hover:underline"
                        :aria-label="`Termine für ${data.titel} anzeigen`"
                    >
                        {{ data.titel }}
                    </RouterLink>
                    <div v-if="data.untertitel" class="text-sm text-muted-color">{{ data.untertitel }}</div>
                </template>
            </Column>

            <Column header="Kategorien" v-bind="desktopOnlyColumn">
                <template #body="{ data }: { data: Ereignis }">{{ data.kategorie?.map((kategorie) => kategorie.name).join(', ') || '-' }}</template>
            </Column>

            <Column header="Ort">
                <template #body="{ data }: { data: Ereignis }">{{ data.ort.bezeichnung }}, {{ data.ort.adresse.ort }}</template>
            </Column>

            <Column header="Veranstalter" v-bind="desktopOnlyColumn">
                <template #body="{ data }: { data: Ereignis }">{{ data.veranstalter?.bezeichnung ?? '-' }}</template>
            </Column>

            <Column header="Eintritt" v-bind="desktopOnlyColumn">
                <template #body="{ data }: { data: Ereignis }">
                    <Tag v-if="data.kostenlos" value="Frei" severity="success" />
                    <Tag v-else value="Kostenpflichtig" severity="secondary" />
                </template>
            </Column>

            <Column header="Termine" class="w-24 text-center">
                <template #body="{ data }: { data: Ereignis }">
                    <span v-if="data.anzahl_termine > 0">{{ data.anzahl_termine }}</span>
                    <div v-else-if="data.anzahl_termine === 0" class="p-tag p-tag-danger">Keine</div>
                </template>
            </Column>

            <Column class="w-0 whitespace-nowrap">
                <template #header><span class="sr-only">Aktionen</span></template>
                <template #body="{ data }: { data: Ereignis }">
                    <RowActions :bezeichnung="data.titel" @edit="openEditEreignis(data)" @delete="onDeleteEreignis(data)">
                        <Button
                            v-tooltip.top="'Termin hinzufügen'"
                            icon="pi pi-calendar-plus"
                            outlined
                            rounded
                            severity="secondary"
                            :aria-label="`Termin für ${data.titel} hinzufügen`"
                            @click="openTerminFuer(data)"
                        />
                    </RowActions>
                </template>
            </Column>
        </DataTable>
    </AdminListCard>

    <EreignisDialog v-model:visible="ereignisDialogVisible" :item="selectedEreignis" :saving="ereignisSaving" @save="onSaveEreignis" />

    <TerminDialog v-model:visible="terminDialogVisible" :item="null" :veranstaltung-id="terminEreignis?.id ?? null" :saving="terminSaving" @save="onSaveTermin" />
</template>
