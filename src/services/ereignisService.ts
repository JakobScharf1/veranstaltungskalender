import type { Ereignis, EreignisPayload, PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

type CreateEreignisResponse = { id: number } | { data: { id: number } }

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
    async createEreignis(payload: EreignisPayload): Promise<number> {
        const response = await apiClient.post<CreateEreignisResponse | null>('/ereignisse', payload)
        if (response === null) {
            throw new Error('Die Veranstaltung wurde ohne ID in der API-Antwort angelegt.')
        }

        const id = 'data' in response ? response.data.id : response.id
        if (!Number.isSafeInteger(id) || id < 1) {
            throw new Error('Die API hat eine ungültige Veranstaltungs-ID zurückgegeben.')
        }

        return id
    },
    updateEreignis(id: number, payload: EreignisPayload): Promise<void> {
        return apiClient.put(`/ereignisse/${id}`, payload)
    },
    uploadBild(id: number, picture: File): Promise<void> {
        const formData = new FormData()
        formData.append('picture', picture)
        return apiClient.post(`/ereignisse/${id}/picture`, formData)
    },
    deleteBild(id: number): Promise<void> {
        return apiClient.delete(`/ereignisse/${id}/picture`)
    },
    deleteEreignis(id: number): Promise<void> {
        return apiClient.delete(`/ereignisse/${id}`)
    }
}
