import type { Ereignis, EreignisPayload, PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'
import { apiClient } from './api/client'

export const ereignisService = {
    getEreignisse(query?: PaginationQuery & QueryParams): Promise<ResourceCollectionResponse<Ereignis>> {
        return apiClient.get('/ereignisse', query)
    },
    getEreignisById(id: number): Promise<Ereignis> {
        return apiClient.get(`/ereignisse/${id}`)
    },
    createEreignis(payload: EreignisPayload): Promise<void> {
        return apiClient.post('/ereignisse', payload)
    },
    updateEreignis(id: number, payload: EreignisPayload): Promise<void> {
        return apiClient.put(`/ereignisse/${id}`, payload)
    },
    deleteEreignis(id: number): Promise<void> {
        return apiClient.delete(`/ereignisse/${id}`)
    }
}
