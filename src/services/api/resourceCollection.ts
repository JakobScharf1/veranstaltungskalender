import type { PaginationQuery, QueryParams, ResourceCollectionResponse } from '@/types'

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
