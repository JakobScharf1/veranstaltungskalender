import type { CurrentUser, LoginResponse, PasswortPayload, ProfilPayload, VerificationRequest } from '@/types'
import { apiClient } from './api/client'

export const authService = {
    login: (username: string, password: string): Promise<LoginResponse> => apiClient.post<LoginResponse>('/login', { username, password }),

    logout: (): Promise<void> => apiClient.post('/logout'),

    getMe: async (): Promise<CurrentUser> => {
        const response = await apiClient.get<{ data: CurrentUser }>('/me')
        return response.data
    },

    updateMe: (payload: ProfilPayload | PasswortPayload): Promise<void> => apiClient.put('/me', payload),

    sendVerificationMail: (request: VerificationRequest): Promise<void> => apiClient.post('/email/verification-notification', undefined, request)
}
