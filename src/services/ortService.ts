import type { Ort, OrtPayload, PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

type CreateOrtResponse = { id: number } | { data: { id: number } }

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
    async createOrt(payload: OrtPayload): Promise<number> {
        const response = await apiClient.post<CreateOrtResponse | null>('/orte', payload)
        if (response === null) {
            throw new Error('Der Ort wurde ohne ID in der API-Antwort angelegt.')
        }

        const id = 'data' in response ? response.data.id : response.id
        if (!Number.isSafeInteger(id) || id < 1) {
            throw new Error('Die API hat eine ungültige Orts-ID zurückgegeben.')
        }

        return id
    },
    updateOrt(id: number, payload: OrtPayload): Promise<void> {
        return apiClient.put(`/orte/${id}`, payload)
    },
    uploadBild(id: number, picture: File): Promise<void> {
        const formData = new FormData()
        formData.append('picture', picture)
        return apiClient.post(`/orte/${id}/picture`, formData)
    },
    deleteBild(id: number): Promise<void> {
        return apiClient.delete(`/orte/${id}/picture`)
    },
    deleteOrt(id: number): Promise<void> {
        return apiClient.delete(`/orte/${id}`)
    }
}
