import type { PaginationQuery, QueryParams, ResourceCollectionResponse, Termin, TerminCountByDay, TerminCreatePayload, TerminQuery, TerminSerie, TerminSerieCreatePayload, TerminSerieUpdatePayload, TerminUpdatePayload } from '@/types'
import { apiClient } from './api/client'
import { useAuthStore } from '@/store/auth'

export const terminService = {
    getTermine(query?: TerminQuery & PaginationQuery & QueryParams): Promise<ResourceCollectionResponse<Termin>> {
        return apiClient.get('/termine', query)
    },
    getTermineUnpaged(query?: TerminQuery & PaginationQuery & QueryParams): Promise<{ data: Termin[] }> {
        return apiClient.get('/termine', { ...query, pagination: false })
    },
    getTerminCountsByDay(from: string, to: string): Promise<{ data: TerminCountByDay[] }> {
        return apiClient.get('/termine/counts-by-day', { from, to })
    },
    searchTermine(q: string): Promise<ResourceCollectionResponse<Termin>> {
        const auth = useAuthStore()
        if (auth.isSuperadmin) {
            return apiClient.get('/search/termine', { q: q, limit: 50 })    
        } else {
            const partnerId = auth.user?.partner_ids[0] ?? import.meta.env.VITE_PARTNER_ID
            return apiClient.get('/search/termine', { q: q, limit: 50, partner_id: partnerId })
        }
    },
    async getTerminById(id: number): Promise<Termin> {
        const response = await apiClient.get<Termin | { data: Termin }>(`/termine/${id}`)
        return 'data' in response ? response.data : response
    },
    createTermin(payload: TerminCreatePayload): Promise<void> {
        return apiClient.post('/termine', payload)
    },
    createSerie(payload: TerminSerieCreatePayload): Promise<void> {
        return apiClient.post('/serien', payload)
    },
    async getSerieById(id: number): Promise<TerminSerie> {
        const response = await apiClient.get<TerminSerie | { data: TerminSerie }>(`/serien/${id}`)
        return 'data' in response ? response.data : response
    },
    updateSerie(id: number, payload: TerminSerieUpdatePayload): Promise<void> {
        return apiClient.put(`/serien/${id}`, payload)
    },
    updateTermin(id: number, payload: TerminUpdatePayload): Promise<void> {
        return apiClient.put(`/termine/${id}`, payload)
    },
    deleteTermine(ids: number[]): Promise<void> {
        return apiClient.delete('/termine', { ids })
    }
}
