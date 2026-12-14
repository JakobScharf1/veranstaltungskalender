import { veranstalterService } from '@/services/veranstalterService'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import type { ResourceCollectionLinks, ResourceCollectionMeta, Veranstalter, VeranstalterPayload } from '@/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useVeranstalterStore = defineStore('veranstalter', () => {
    const items = ref<Veranstalter[]>([])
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

    async function loadVeranstalter(force = false, page = meta.value.current_page, perPage = meta.value.per_page): Promise<void> {
        if (loaded.value && !force && page === meta.value.current_page && perPage === meta.value.per_page) return

        loading.value = true
        try {
            const response = await veranstalterService.getVeranstalter({ page, per_page: perPage })
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function loadVeranstalterPage(firstRow: number, perPage: number): Promise<void> {
        const page = Math.floor(firstRow / perPage) + 1
        await loadVeranstalter(true, page, perPage)
    }

    async function searchVeranstalter(query: string | null): Promise<void> {
        if (query === null || query.trim() === '') {
            await loadVeranstalter(true)
            return
        }

        loading.value = true
        try {
            const response = await veranstalterService.searchVeranstalter(query.trim())
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function createVeranstalter(payload: VeranstalterPayload): Promise<number> {
        const id = await veranstalterService.createVeranstalter(payload)
        await loadVeranstalter(true)
        return id
    }

    async function updateVeranstalter(id: number, payload: VeranstalterPayload): Promise<void> {
        await veranstalterService.updateVeranstalter(id, payload)
        await loadVeranstalter(true)
    }

    async function uploadBild(id: number, picture: File): Promise<void> {
        await veranstalterService.uploadBild(id, picture)
        await loadVeranstalter(true)
    }

    async function deleteBild(id: number): Promise<void> {
        await veranstalterService.deleteBild(id)
        await loadVeranstalter(true)
    }

    async function deleteVeranstalter(id: number): Promise<void> {
        await veranstalterService.deleteVeranstalter(id)
        const page = items.value.length === 1 && meta.value.current_page > 1 ? meta.value.current_page - 1 : meta.value.current_page
        await loadVeranstalter(true, page, meta.value.per_page)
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
        load: loadVeranstalter,
        loadPage: loadVeranstalterPage,
        search: searchVeranstalter,
        create: createVeranstalter,
        update: updateVeranstalter,
        uploadBild,
        deleteBild,
        remove: deleteVeranstalter
    }
})
