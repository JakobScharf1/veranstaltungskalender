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
    createPartner(payload: PartnerCreatePayload): Promise<void> {
        return apiClient.post('/partner', payload)
    },
    async updatePartner(id: number, payload: PartnerUpdatePayload): Promise<void> {
        await apiClient.put(`/partner/${id}`, { name: payload.name })
        await Promise.all([
            apiClient.post(`/partner/${id}/veranstalter/sync`, { ids: payload.veranstalter }),
            apiClient.post(`/partner/${id}/orte/sync`, { ids: payload.orte })
        ])
    }
}
