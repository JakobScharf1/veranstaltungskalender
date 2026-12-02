import type { Ort, OrtPayload, PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

export const ortService = {
    getOrte(query?: PaginationQuery & QueryParams): Promise<ResourceCollectionResponse<Ort>> {
        return apiClient.get('/orte', query)
    },
    searchOrte(q: string): Promise<ResourceCollectionResponse<Ort>> {
        return apiClient.get('/search/orte', createSearchParams(q))
    },
    getOrtById(id: number): Promise<Ort> {
        return apiClient.get(`/orte/${id}`)
    },
    createOrt(payload: OrtPayload): Promise<void> {
        return apiClient.post('/orte', payload)
    },
    updateOrt(id: number, payload: OrtPayload): Promise<void> {
        return apiClient.put(`/orte/${id}`, payload)
    },
    deleteOrt(id: number): Promise<void> {
        return apiClient.delete(`/orte/${id}`)
    }
}
