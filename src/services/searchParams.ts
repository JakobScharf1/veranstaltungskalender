import { useAuthStore } from '@/store/auth'
import type { QueryParams } from '@/types'

export function createSearchParams(query: string): QueryParams {
    const auth = useAuthStore()
    const params: QueryParams = { q: query, limit: 50 }

    if (!auth.isSuperadmin) {
        const partnerId = auth.user?.partner_ids[0] ?? import.meta.env.VITE_PARTNER_ID
        if (partnerId !== undefined) params.partner_id = partnerId
    }

    return params
}
