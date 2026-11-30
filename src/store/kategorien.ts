import { kategorieService } from '@/services/kategorieService'
import type { Kategorie, KategoriePayload } from '@/types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useKategorienStore = defineStore('kategorien', () => {
    const items = ref<Kategorie[]>([])
    const loading = ref(false)
    const loaded = ref(false)

    async function loadKategorien(force = false): Promise<void> {
        if (loaded.value && !force) return

        loading.value = true
        try {
            items.value = await kategorieService.getKategorien()
            loaded.value = true
        } finally {
            loading.value = false
        }
    }

    async function createKategorie(payload: KategoriePayload): Promise<void> {
        await kategorieService.createKategorie(payload)
        await loadKategorien(true)
    }

    async function updateKategorie(id: number, payload: KategoriePayload): Promise<void> {
        await kategorieService.updateKategorie(id, payload)
        await loadKategorien(true)
    }

    async function deleteKategorie(id: number): Promise<void> {
        await kategorieService.deleteKategorie(id)
        await loadKategorien(true)
    }

    return {
        items,
        loading,
        load: loadKategorien,
        create: createKategorie,
        update: updateKategorie,
        remove: deleteKategorie
    }
})
