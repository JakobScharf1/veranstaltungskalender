import type { Ereignis, EreignisPayload, PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

export const ereignisService = {
    getEreignisse(query?: PaginationQuery & QueryParams): Promise<ResourceCollectionResponse<Ereignis>> {
        return apiClient.get('/ereignisse', query)
    },
    searchEreignisse(q: string): Promise<ResourceCollectionResponse<Ereignis>> {
        return apiClient.get('/search/ereignisse', createSearchParams(q))
    },
    async getEreignisById(id: number): Promise<Ereignis> {
        const response = await apiClient.get<Ereignis | { data: Ereignis }>(`/ereignisse/${id}`)
        return 'data' in response ? response.data : response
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
