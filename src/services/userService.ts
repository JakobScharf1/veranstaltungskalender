import type { User, UserCreatePayload, UserUpdatePayload } from '@/types'
import { apiClient } from './api/client'
import { createSearchParams } from './searchParams'

export const userService = {
    async getUsers(): Promise<User[]> {
        const response = await apiClient.get<{ data: User[] }>('/users', { pagination: false })
        return response.data
    },

    searchUsers(q: string): Promise<{ data: User[] }> {
        return apiClient.get<{ data: User[] }>('/search/users', createSearchParams(q))
    },

    createUser(payload: UserCreatePayload): Promise<void> {
        return apiClient.post('/users', payload)
    },

    updateUser(id: number, payload: UserUpdatePayload): Promise<void> {
        return apiClient.put(`/users/${id}`, payload)
    },

    deleteUser(id: number): Promise<void> {
        return apiClient.delete(`/users/${id}`)
    },

    activateUser(id: number): Promise<void> {
        return apiClient.post(`/users/${id}/activate`)
    }
}
