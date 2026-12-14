import type { PaginationQuery, QueryParams, ResourceCollectionResponse, Veranstalter, VeranstalterPayload } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

type CreateVeranstalterResponse = { id: number } | { data: { id: number } }

export const veranstalterService = {
    getVeranstalter(query?: PaginationQuery & QueryParams): Promise<ResourceCollectionResponse<Veranstalter>> {
        return apiClient.get('/veranstalter', query)
    },
    searchVeranstalter(q: string): Promise<ResourceCollectionResponse<Veranstalter>> {
        return apiClient.get('/search/veranstalter', createSearchParams(q))
    },
    getVeranstalterById(id: number): Promise<Veranstalter> {
        return apiClient.get(`/veranstalter/${id}`)
    },
    async createVeranstalter(payload: VeranstalterPayload): Promise<number> {
        const response = await apiClient.post<CreateVeranstalterResponse | null>('/veranstalter', payload)
        if (response === null) {
            throw new Error('Der Veranstalter wurde ohne ID in der API-Antwort angelegt.')
        }

        const id = 'data' in response ? response.data.id : response.id
        if (!Number.isSafeInteger(id) || id < 1) {
            throw new Error('Die API hat eine ungültige Veranstalter-ID zurückgegeben.')
        }

        return id
    },
    updateVeranstalter(id: number, payload: VeranstalterPayload): Promise<void> {
        return apiClient.put(`/veranstalter/${id}`, payload)
    },
    uploadBild(id: number, picture: File): Promise<void> {
        const formData = new FormData()
        formData.append('picture', picture)
        return apiClient.post(`/veranstalter/${id}/picture`, formData)
    },
    deleteBild(id: number): Promise<void> {
        return apiClient.delete(`/veranstalter/${id}/picture`)
    },
    deleteVeranstalter(id: number): Promise<void> {
        return apiClient.delete(`/veranstalter/${id}`)
    }
}
