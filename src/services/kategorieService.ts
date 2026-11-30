import type { Kategorie, KategoriePayload } from '@/types'
import { apiClient } from './api/client'

export const kategorieService = {
    async getKategorien(): Promise<Kategorie[]> {
        const response = await apiClient.get<{ data: Kategorie[] }>('/kategorien')
        return response.data
    },
    getKategorieById(id: number): Promise<Kategorie> {
        return apiClient.get(`/kategorien/${id}`)
    },
    createKategorie(payload: KategoriePayload): Promise<void> {
        return apiClient.post('/kategorien', payload)
    },
    updateKategorie(id: number, payload: KategoriePayload): Promise<void> {
        return apiClient.put(`/kategorien/${id}`, payload)
    },
    deleteKategorie(id: number): Promise<void> {
        return apiClient.delete(`/kategorien/${id}`)
    }
}
