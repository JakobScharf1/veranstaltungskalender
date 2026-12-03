import { terminService } from '@/services/terminService'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import type { ResourceCollectionLinks, ResourceCollectionMeta, Termin, TerminCreatePayload, TerminSerie, TerminSerieCreatePayload, TerminSerieUpdatePayload, TerminUpdatePayload } from '@/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useTermineStore = defineStore('termine', () => {
    const items = ref<Termin[]>([])
    const loading = ref(false)
    const loaded = ref(false)
    const meta = ref<ResourceCollectionMeta>({
        current_page: 1,
        from: null,
        last_page: 1,
        per_page: DEFAULT_PAGE_SIZE,
        to: null,
        total: 0
    })
    const links = ref<ResourceCollectionLinks>({})
    const first = computed(() => {
        const firstRecord = meta.value.from ?? (meta.value.current_page - 1) * meta.value.per_page + 1
        return Math.max(firstRecord - 1, 0)
    })
    const rows = computed(() => meta.value.per_page)
    const rowsPerPageOptions = computed(() => getPageSizeOptions(rows.value))
    const totalRecords = computed(() => meta.value.total)

    async function loadTermine(force = false, page = meta.value.current_page, perPage = meta.value.per_page): Promise<void> {
        if (loaded.value && !force && page === meta.value.current_page && perPage === meta.value.per_page) return

        loading.value = true
        try {
            const response = await terminService.getTermine({ page, per_page: perPage })
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function loadTerminePage(firstRow: number, perPage: number): Promise<void> {
        const page = Math.floor(firstRow / perPage) + 1
        await loadTermine(true, page, perPage)
    }

    async function searchTermine(query: string | null): Promise<void> {
        if (query === null || query.trim() === "") {
            await loadTermine(true)
            return
        }

        loading.value = true
        try {
            const response = await terminService.searchTermine(query.trim())
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function createTermin(payload: TerminCreatePayload): Promise<void> {
        await terminService.createTermin(payload)
        await loadTermine(true)
    }

    async function createTerminSerie(payload: TerminSerieCreatePayload): Promise<void> {
        await terminService.createSerie(payload)
        await loadTermine(true)
    }

    function getTerminSerie(id: number): Promise<TerminSerie> {
        return terminService.getSerieById(id)
    }

    async function updateTerminSerie(id: number, payload: TerminSerieUpdatePayload): Promise<void> {
        await terminService.updateSerie(id, payload)
        await loadTermine(true)
    }

    async function updateTermin(id: number, payload: TerminUpdatePayload): Promise<void> {
        await terminService.updateTermin(id, payload)
        await loadTermine(true)
    }

    async function deleteTermine(ids: number[]): Promise<void> {
        await terminService.deleteTermine(ids)
        const page = items.value.length === ids.length && meta.value.current_page > 1 ? meta.value.current_page - 1 : meta.value.current_page
        await loadTermine(true, page, meta.value.per_page)
    }

    return {
        items,
        loading,
        meta,
        links,
        first,
        rows,
        rowsPerPageOptions,
        totalRecords,
        load: loadTermine,
        loadPage: loadTerminePage,
        searchTermine,
        create: createTermin,
        createSerie: createTerminSerie,
        getSerie: getTerminSerie,
        updateSerie: updateTerminSerie,
        update: updateTermin,
        remove: deleteTermine
    }
})
