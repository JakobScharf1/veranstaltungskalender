import type { PaginationQuery, QueryParams, ResourceCollectionResponse, Veranstalter, VeranstalterPayload } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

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
    createVeranstalter(payload: VeranstalterPayload): Promise<void> {
        return apiClient.post('/veranstalter', payload)
    },
    updateVeranstalter(id: number, payload: VeranstalterPayload): Promise<void> {
        return apiClient.put(`/veranstalter/${id}`, payload)
    },
    deleteVeranstalter(id: number): Promise<void> {
        return apiClient.delete(`/veranstalter/${id}`)
    }
}
