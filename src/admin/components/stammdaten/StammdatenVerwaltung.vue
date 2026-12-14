<script setup lang="ts">
import AdminListCard from '@/admin/components/common/AdminListCard.vue'
import BildVorschau from '@/admin/components/common/BildVorschau.vue'
import RowActions from '@/admin/components/common/RowActions.vue'
import SocialLinkButtons from '@/admin/components/common/SocialLinkButtons.vue'
import { desktopOnlyColumn, tableDefaults } from '@/admin/config/table'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { useEditDialog } from '@/admin/composables/useEditDialog'
import type { ResourceStore, Stammdaten, StammdatenPayload } from '@/types'
import { onMounted } from 'vue'
import StammdatenDialog from './StammdatenDialog.vue'

/** Listen-Verwaltung für Orte und Veranstalter. */
const props = defineProps<{
    store: ResourceStore<Stammdaten, StammdatenPayload>
    /** Mehrzahl, z. B. „Orte" */
    titel: string
    /** Einzahl, z. B. „Ort" */
    einzahl: string
}>()

const { run, confirmDelete } = useAdminFeedback()
const { visible, selected, saving, openCreate, openEdit, save } = useEditDialog<Stammdaten>()

onMounted(() => {
    void run(() => props.store.load(true))
})

function onSave(payload: StammdatenPayload, picture: File | null, deletePicture: boolean): void {
    const item = selected.value

    void save(async () => {
        let createdId: number | null = null
        const saved = await run(async () => {
            if (item) {
                await props.store.update(item.id, payload)
            } else {
                createdId = await props.store.create(payload)
            }
        }, `${props.einzahl} wurde gespeichert.`)

        if (saved && (picture || deletePicture)) {
            const id = item?.id ?? createdId
            if (id !== null) {
                const updatePicture = picture
                    ? () => props.store.uploadBild(id, picture)
                    : () => props.store.deleteBild(id)
                const successMessage = picture ? 'Bild wurde hochgeladen.' : 'Bild wurde gelöscht.'
                const updated = await run(updatePicture, successMessage)
                if (!updated && deletePicture && !picture) return false
            }
        }

        return saved
    })
}

function onDelete(item: Stammdaten): void {
    confirmDelete(`Möchtest du „${item.bezeichnung}" wirklich löschen?`, () => props.store.remove(item.id), `${props.einzahl} wurde gelöscht.`)
}

function onSearch(query: string): void {
    void props.store.search(query)
}

function formatAdresse(item: Stammdaten): string {
    const plzOrt = [item.adresse.plz, item.adresse.ort].filter(Boolean).join(' ')
    return [item.adresse.strasse, plzOrt].filter(Boolean).join(', ')
}
</script>

<template>
    <AdminListCard :titel="titel" :create-label="`Neuer ${einzahl}`" @create="openCreate" @search="onSearch">
        <DataTable
            v-bind="tableDefaults"
            :value="store.items"
            :loading="store.loading"
            :lazy="true"
            :first="store.first"
            :rows="store.rows"
            :rows-per-page-options="store.rowsPerPageOptions"
            :total-records="store.totalRecords"
            @page="run(() => store.loadPage($event.first, $event.rows))"
        >
            <template #empty>Keine {{ titel }} vorhanden.</template>

            <Column header="Bild" class="w-20">
                <template #body="{ data }: { data: Stammdaten }">
                    <BildVorschau
                        v-if="data.thumbnail_url || data.picture_url || data.picture"
                        :src="data.thumbnail_url ?? data.picture_url ?? data.picture ?? ''"
                        :src-full="data.picture_url ?? data.picture ?? data.thumbnail_url"
                        :alt="`Bild von ${data.bezeichnung}`"
                    />
                    <span v-else class="text-muted-color">-</span>
                </template>
            </Column>

            <Column header="Bezeichnung">
                <template #body="{ data }: { data: Stammdaten }">
                    <div class="font-medium">{{ data.bezeichnung }}</div>
                    <div v-if="data.bezeichnung_alternativ" class="text-sm text-muted-color">{{ data.bezeichnung_alternativ }}</div>
                </template>
            </Column>

            <Column header="Adresse">
                <template #body="{ data }: { data: Stammdaten }">{{ formatAdresse(data) }}</template>
            </Column>

            <Column header="Kontakt" v-bind="desktopOnlyColumn">
                <template #body="{ data }: { data: Stammdaten }">
                    <div v-if="data.tel">{{ data.tel }}</div>
                    <a v-if="data.email" :href="`mailto:${data.email}`" class="text-primary">{{ data.email }}</a>
                </template>
            </Column>

            <Column class="w-0 whitespace-nowrap">
                <template #header><span class="sr-only">Aktionen</span></template>
                <template #body="{ data }: { data: Stammdaten }">
                    <RowActions :bezeichnung="data.bezeichnung" @edit="openEdit(data)" @delete="onDelete(data)">
                        <SocialLinkButtons
                            :bezeichnung="data.bezeichnung"
                            :website="data.home"
                            :facebook="data.facebook"
                            :instagram="data.insta"
                        />
                    </RowActions>
                </template>
            </Column>
        </DataTable>
    </AdminListCard>

    <StammdatenDialog v-model:visible="visible" :item="selected" :einzahl="einzahl" :saving="saving" @save="onSave" />
</template>
