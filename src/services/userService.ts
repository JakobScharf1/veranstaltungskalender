import type { UserCreatePayload } from '@/types'
import { apiClient } from './api/client'

export const userService = {
    createUser(payload: UserCreatePayload): Promise<void> {
        return apiClient.post('/users', payload)
    }
}
