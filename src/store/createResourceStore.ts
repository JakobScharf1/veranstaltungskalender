import type { ResourceService } from '@/services/api/resourceService'
import { DEFAULT_PAGE_SIZE, getPageSizeOptions } from '@/constants/pagination'
import type { ResourceCollectionLinks, ResourceCollectionMeta } from '@/types'
import { defineStore } from 'pinia'
import { computed, ref, type Ref } from 'vue'

type StoreService<TEntity, TCreate, TUpdate> = Pick<ResourceService<TEntity, TCreate, TUpdate>, 'getAll' | 'create' | 'update' | 'remove'>

export function createResourceStore<TEntity extends { id: number }, TCreate, TUpdate = TCreate>(id: string, service: StoreService<TEntity, TCreate, TUpdate>) {
    return defineStore(id, () => {
        const items = ref([]) as Ref<TEntity[]>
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

        async function load(force = false, page = meta.value.current_page, perPage = meta.value.per_page): Promise<void> {
            if (loaded.value && !force && page === meta.value.current_page && perPage === meta.value.per_page) return

            loading.value = true
            try {
                const response = await service.getAll({ page, per_page: perPage })
                items.value = response.data
                meta.value = response.meta
                links.value = response.links
                loaded.value = true
            } finally {
                loading.value = false
            }
        }

        async function loadPage(firstRow: number, perPage: number): Promise<void> {
            const page = Math.floor(firstRow / perPage) + 1
            await load(true, page, perPage)
        }

        async function create(payload: TCreate): Promise<void> {
            await service.create(payload)
            await load(true)
        }

        async function update(entityId: number, payload: TUpdate): Promise<void> {
            await service.update(entityId, payload)
            await load(true)
        }

        async function remove(entityId: number): Promise<void> {
            await service.remove(entityId)
            const page = items.value.length === 1 && meta.value.current_page > 1 ? meta.value.current_page - 1 : meta.value.current_page
            await load(true, page, meta.value.per_page)
        }

        return { items, loading, meta, links, first, rows, rowsPerPageOptions, totalRecords, load, loadPage, create, update, remove }
    })
}
