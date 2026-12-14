import { ortService } from '@/services/ortService'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import type { Ort, OrtPayload, ResourceCollectionLinks, ResourceCollectionMeta } from '@/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useOrteStore = defineStore('orte', () => {
    const items = ref<Ort[]>([])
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

    async function loadOrte(force = false, page = meta.value.current_page, perPage = meta.value.per_page): Promise<void> {
        if (loaded.value && !force && page === meta.value.current_page && perPage === meta.value.per_page) return

        loading.value = true
        try {
            const response = await ortService.getOrte({ page, per_page: perPage })
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function loadOrtePage(firstRow: number, perPage: number): Promise<void> {
        const page = Math.floor(firstRow / perPage) + 1
        await loadOrte(true, page, perPage)
    }

    async function searchOrte(query: string | null): Promise<void> {
        if (query === null || query.trim() === '') {
            await loadOrte(true)
            return
        }

        loading.value = true
        try {
            const response = await ortService.searchOrte(query.trim())
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function createOrt(payload: OrtPayload): Promise<number> {
        const id = await ortService.createOrt(payload)
        await loadOrte(true)
        return id
    }

    async function updateOrt(id: number, payload: OrtPayload): Promise<void> {
        await ortService.updateOrt(id, payload)
        await loadOrte(true)
    }

    async function uploadBild(id: number, picture: File): Promise<void> {
        await ortService.uploadBild(id, picture)
        await loadOrte(true)
    }

    async function deleteBild(id: number): Promise<void> {
        await ortService.deleteBild(id)
        await loadOrte(true)
    }

    async function deleteOrt(id: number): Promise<void> {
        await ortService.deleteOrt(id)
        const page = items.value.length === 1 && meta.value.current_page > 1 ? meta.value.current_page - 1 : meta.value.current_page
        await loadOrte(true, page, meta.value.per_page)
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
        load: loadOrte,
        loadPage: loadOrtePage,
        search: searchOrte,
        create: createOrt,
        update: updateOrt,
        uploadBild,
        deleteBild,
        remove: deleteOrt
    }
})
