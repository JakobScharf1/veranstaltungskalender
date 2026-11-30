import { partnerService } from '@/services/partnerService'
import { userService } from '@/services/userService'
import type { Partner, PartnerCreatePayload, PartnerUpdatePayload, UserCreatePayload } from '@/types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Partner-Verwaltung (nur Admin). Die API bietet hier kein Löschen. */
export const usePartnerStore = defineStore('partner', () => {
    const items = ref<Partner[]>([])
    const loading = ref(false)

    async function load(): Promise<void> {
        loading.value = true
        try {
            items.value = await partnerService.getPartners()
        } finally {
            loading.value = false
        }
    }

    async function create(payload: PartnerCreatePayload): Promise<void> {
        await partnerService.createPartner(payload)
        await load()
    }

    async function update(id: number, payload: PartnerUpdatePayload): Promise<void> {
        await partnerService.updatePartner(id, payload)
        await load()
    }

    async function createUser(payload: UserCreatePayload): Promise<void> {
        await userService.createUser(payload)
    }

    return { items, loading, load, create, update, createUser }
})
