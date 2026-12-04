import { ereignisService } from '@/services/ereignisService'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import type { Ereignis, EreignisPayload, ResourceCollectionLinks, ResourceCollectionMeta } from '@/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

/** „Ereignisse" der API = „Veranstaltungen" in der Oberfläche */
export const useEreignisseStore = defineStore('ereignisse', () => {
    const items = ref<Ereignis[]>([])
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

    async function loadEreignisse(force = false, page = meta.value.current_page, perPage = meta.value.per_page): Promise<void> {
        if (loaded.value && !force && page === meta.value.current_page && perPage === meta.value.per_page) return

        loading.value = true
        try {
            const response = await ereignisService.getEreignisse({ page, per_page: perPage })
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function loadEreignissePage(firstRow: number, perPage: number): Promise<void> {
        const page = Math.floor(firstRow / perPage) + 1
        await loadEreignisse(true, page, perPage)
    }

    async function searchEreignisse(query: string | null): Promise<void> {
        if (query === null || query.trim() === '') {
            await loadEreignisse(true)
            return
        }

        loading.value = true
        try {
            const response = await ereignisService.searchEreignisse(query.trim())
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function createEreignis(payload: EreignisPayload): Promise<number> {
        const id = await ereignisService.createEreignis(payload)
        await loadEreignisse(true)
        return id
    }

    async function updateEreignis(id: number, payload: EreignisPayload): Promise<void> {
        await ereignisService.updateEreignis(id, payload)
        await loadEreignisse(true)
    }

    async function deleteEreignis(id: number): Promise<void> {
        await ereignisService.deleteEreignis(id)
        const page = items.value.length === 1 && meta.value.current_page > 1 ? meta.value.current_page - 1 : meta.value.current_page
        await loadEreignisse(true, page, meta.value.per_page)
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
        load: loadEreignisse,
        loadPage: loadEreignissePage,
        search: searchEreignisse,
        create: createEreignis,
        update: updateEreignis,
        remove: deleteEreignis
    }
})
