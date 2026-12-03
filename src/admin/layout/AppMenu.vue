<script setup lang="ts">
import { useAuthStore } from '@/store/auth'
import type { Rolle } from '@/types'
import { computed } from 'vue'
import AppMenuItem from './AppMenuItem.vue'

type MenuEintrag = {
    label: string
    icon: string
    to: string
    rollen: Rolle[]
}

const MENU_EINTRAEGE: MenuEintrag[] = [
    { label: 'Termine', icon: 'pi pi-fw pi-calendar', to: '/mgmt/termine', rollen: ['user', 'admin', 'superadmin'] },
    { label: 'Veranstaltungen', icon: 'pi pi-fw pi-star', to: '/mgmt/veranstaltungen', rollen: ['user', 'admin', 'superadmin'] },
    { label: 'Orte', icon: 'pi pi-fw pi-map-marker', to: '/mgmt/orte', rollen: ['user', 'admin', 'superadmin'] },
    { label: 'Veranstalter', icon: 'pi pi-fw pi-users', to: '/mgmt/veranstalter', rollen: ['admin', 'superadmin'] },
    { label: 'Kategorien', icon: 'pi pi-fw pi-tags', to: '/mgmt/kategorien', rollen: ['admin', 'superadmin'] },
    { label: 'Partner', icon: 'pi pi-fw pi-briefcase', to: '/mgmt/partner', rollen: ['superadmin'] },
    { label: 'Nutzer', icon: 'pi pi-fw pi-user-edit', to: '/mgmt/nutzer', rollen: ['admin', 'superadmin'] },
    { label: 'Konfiguration', icon: 'pi pi-fw pi-cog', to: '/mgmt/konfiguration', rollen: ['admin'] },
]

const authStore = useAuthStore()

const model = computed(() => [
    {
        label: 'Verwaltung',
        items: MENU_EINTRAEGE.filter((eintrag) => eintrag.rollen.includes(authStore.rolle))
    }
])
</script>

<template>
    <nav aria-label="Verwaltung">
        <ul class="layout-menu">
            <AppMenuItem v-for="(item, index) in model" :key="item.label" :item="item" :index="index" />
        </ul>
    </nav>
</template>
