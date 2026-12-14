export type QueryValue = string | number | boolean | null | undefined

export type QueryParams = Record<string, QueryValue>

export type PaginationQuery = {
    page?: number
    per_page?: number
    pagination?: boolean
}

export type ResourceCollectionMeta = {
    current_page: number
    from: number | null
    last_page: number
    per_page: number
    to: number | null
    total: number
}

export type ResourceCollectionLinks = Record<string, string | null>

export type ResourceCollectionResponse<TEntity> = {
    data: TEntity[]
    meta: ResourceCollectionMeta
    links: ResourceCollectionLinks
}

/** Fehlerformat des Backends (Laravel) */
export type ApiErrorBody = {
    message?: string
    errors?: Record<string, string[]>
}

/** Einheitliche Schnittstelle der CRUD-Stores, damit Komponenten sie generisch nutzen können. */
export type ResourceStore<TEntity, TCreate, TUpdate = TCreate> = {
    items: TEntity[]
    loading: boolean
    meta: ResourceCollectionMeta
    links: ResourceCollectionLinks
    first: number
    rows: number
    rowsPerPageOptions: number[]
    totalRecords: number
    load: (force?: boolean) => Promise<void>
    loadPage: (first: number, rows: number) => Promise<void>
    search: (query: string | null) => Promise<void>
    create: (payload: TCreate) => Promise<number>
    uploadBild: (id: number, picture: File) => Promise<void>
    deleteBild: (id: number) => Promise<void>
    update: (id: number, payload: TUpdate) => Promise<void>
    remove: (id: number) => Promise<void>
}
