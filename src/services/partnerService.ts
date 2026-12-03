import type { Partner, PartnerCreatePayload, PartnerUpdatePayload } from '@/types'
import { apiClient } from './api/client'

export const partnerService = {
    async getPartners(): Promise<Partner[]> {
        const response = await apiClient.get<{ data: Partner[] }>('/partner')
        return response.data
    },
    getPartnerById(id: number): Promise<Partner> {
        return apiClient.get(`/partner/${id}`)
    },
    async getAllVeranstalter(): Promise<Partner['veranstalter']> {
        const response = await apiClient.get<{ data: Partner['veranstalter'] }>('/veranstalter', { pagination: false })
        return response.data
    },
    async getAllOrte(): Promise<Partner['orte']> {
        const response = await apiClient.get<{ data: Partner['orte'] }>('/orte', { pagination: false })
        return response.data
    },
    createPartner(payload: PartnerCreatePayload): Promise<void> {
        return apiClient.post('/partner', payload)
    },
    syncVeranstalter(id: number, ids: number[]): Promise<void> {
        return apiClient.post(`/partner/${id}/veranstalter/sync`, { ids })
    },
    syncOrte(id: number, ids: number[]): Promise<void> {
        return apiClient.post(`/partner/${id}/orte/sync`, { ids })
    },
    async updatePartner(id: number, payload: PartnerUpdatePayload): Promise<void> {
        await apiClient.put(`/partner/${id}`, { name: payload.name })
        await Promise.all([
            partnerService.syncVeranstalter(id, payload.veranstalter),
            partnerService.syncOrte(id, payload.orte)
        ])
    }
}
