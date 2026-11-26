import { partnerService, userService } from '@/services/resources'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import type { Partner, PartnerCreatePayload, PartnerUpdatePayload, ResourceCollectionLinks, ResourceCollectionMeta, UserCreatePayload } from '@/types'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

/** Partner-Verwaltung (nur Superadmin). Die API bietet hier kein Löschen. */
export const usePartnerStore = defineStore('partner', () => {
    const items = ref<Partner[]>([])
    const loading = ref(false)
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

    async function load(page = meta.value.current_page, perPage = meta.value.per_page): Promise<void> {
        loading.value = true
        try {
            const response = await partnerService.getAll({ page, per_page: perPage })
            items.value = response.data
            meta.value = response.meta
            links.value = response.links
        } finally {
            loading.value = false
        }
    }

    async function loadPage(firstRow: number, perPage: number): Promise<void> {
        const page = Math.floor(firstRow / perPage) + 1
        await load(page, perPage)
    }

    async function create(payload: PartnerCreatePayload): Promise<void> {
        await partnerService.create(payload)
        await load()
    }

    async function update(id: number, payload: PartnerUpdatePayload): Promise<void> {
        await partnerService.update(id, payload)
        await load()
    }

    async function createUser(payload: UserCreatePayload): Promise<void> {
        await userService.create(payload)
    }

    return { items, loading, meta, links, first, rows, rowsPerPageOptions, totalRecords, load, loadPage, create, update, createUser }
})
