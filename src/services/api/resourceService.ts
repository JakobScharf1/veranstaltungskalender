import type { PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'
import { apiClient } from './client'

export type ResourceService<TEntity, TCreate, TUpdate = TCreate, TQuery extends QueryParams = QueryParams> = {
    getAll: (query?: TQuery & PaginationQuery) => Promise<ResourceCollectionResponse<TEntity>>
    getById: (id: number) => Promise<TEntity>
    create: (payload: TCreate) => Promise<void>
    update: (id: number, payload: TUpdate) => Promise<void>
    remove: (id: number) => Promise<void>
}

export async function fetchAllResourceItems<TEntity, TQuery extends QueryParams>(
    getPage: (query?: TQuery & PaginationQuery) => Promise<ResourceCollectionResponse<TEntity>>,
    query: TQuery
): Promise<TEntity[]> {
    const firstPage = await getPage({ ...query, page: 1 })
    const items = [...firstPage.data]

    for (let page = 2; page <= firstPage.meta.last_page; page++) {
        const response = await getPage({ ...query, page, per_page: firstPage.meta.per_page })
        items.push(...response.data)
    }

    return items
}

/**
 * Erzeugt die Standard-CRUD-Aufrufe für einen REST-Endpunkt.
 * @param path Collection-Pfad, z. B. `/orte` – Einzelaufrufe nutzen `/orte/{id}`
 */
export function createResourceService<TEntity, TCreate extends object, TUpdate extends object = TCreate, TQuery extends QueryParams = QueryParams>(
    path: string
): ResourceService<TEntity, TCreate, TUpdate, TQuery> {
    return {
        getAll: (query) => apiClient.get<ResourceCollectionResponse<TEntity>>(path, query),
        getById: (id) => apiClient.get<TEntity>(`${path}/${id}`),
        create: (payload) => apiClient.post(path, payload),
        update: (id, payload) => apiClient.put(`${path}/${id}`, payload),
        remove: (id) => apiClient.delete(`${path}/${id}`)
    }
}
