import { userService } from '@/services/userService'
import type { User, UserCreatePayload, UserUpdatePayload } from '@/types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUsersStore = defineStore('users', () => {
    const items = ref<User[]>([])
    const loading = ref(false)

    async function load(): Promise<void> {
        loading.value = true
        try {
            items.value = await userService.getUsers()
        } finally {
            loading.value = false
        }
    }

    async function search(query: string | null): Promise<void> {
        if (query === null || query.trim() === '') {
            await load()
            return
        }

        loading.value = true
        try {
            const response = await userService.searchUsers(query.trim())
            items.value = response.data
        } finally {
            loading.value = false
        }
    }

    async function update(id: number, payload: UserUpdatePayload): Promise<void> {
        await userService.updateUser(id, payload)
        await load()
    }

    async function create(payload: UserCreatePayload): Promise<void> {
        await userService.createUser(payload)
        await load()
    }

    async function remove(id: number): Promise<void> {
        await userService.deleteUser(id)
        await load()
    }

    return { items, loading, load, search, create, update, remove }
})
