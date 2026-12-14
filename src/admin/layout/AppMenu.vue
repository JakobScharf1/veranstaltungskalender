<script setup lang="ts">
import { useAuthStore } from '@/store/auth'
import type { Rolle } from '@/types'
import { useLayout } from '@/admin/layout/composables/layout'
import { computed } from 'vue'
import AppMenuItem from './AppMenuItem.vue'

type MenuEintrag = {
    label: string
    icon: string
    to: string
    rollen: Rolle[]
    command?: () => void
    ariaPressed?: boolean
}

const MENU_EINTRAEGE: MenuEintrag[] = [
    { label: 'Veranstaltungen', icon: 'pi pi-fw pi-star', to: '/mgmt/veranstaltungen', rollen: ['user', 'admin', 'superadmin'] },
    { label: 'Orte', icon: 'pi pi-fw pi-map-marker', to: '/mgmt/orte', rollen: ['user', 'admin', 'superadmin'] },
    { label: 'Veranstalter', icon: 'pi pi-fw pi-users', to: '/mgmt/veranstalter', rollen: ['admin', 'superadmin'] },
    { label: 'Kategorien', icon: 'pi pi-fw pi-tags', to: '/mgmt/kategorien', rollen: ['admin', 'superadmin'] },
    { label: 'Partner', icon: 'pi pi-fw pi-briefcase', to: '/mgmt/partner', rollen: ['superadmin'] },
    { label: 'Nutzer', icon: 'pi pi-fw pi-user-edit', to: '/mgmt/nutzer', rollen: ['admin', 'superadmin'] },
    { label: 'Konfiguration', icon: 'pi pi-fw pi-cog', to: '/mgmt/konfiguration', rollen: ['admin'] },
]

const authStore = useAuthStore()
const { isDarkTheme, toggleDarkMode } = useLayout()

const model = computed(() => [
    {
        label: 'Verwaltung',
        items: MENU_EINTRAEGE.filter((eintrag) => eintrag.rollen.includes(authStore.rolle))
    }
])

const mobileItems = computed<MenuEintrag[]>(() => [
    { label: 'Profil', icon: 'pi pi-fw pi-user', to: '/mgmt/profil', rollen: ['user', 'admin', 'superadmin'] },
    {
        label: isDarkTheme.value ? 'Heller Modus' : 'Dunkler Modus',
        icon: isDarkTheme.value ? 'pi pi-fw pi-sun' : 'pi pi-fw pi-moon',
        to: '',
        rollen: ['user', 'admin', 'superadmin'],
        command: toggleDarkMode,
        ariaPressed: isDarkTheme.value
    }
])
</script>

<template>
    <nav aria-label="Verwaltung">
        <ul class="layout-menu mt-3">
            <AppMenuItem v-for="(item, index) in model" :key="index" :item="item" />

            <AppMenuItem
                v-for="(item, index) in mobileItems"
                :key="index"
                :item="item"
                :root="false"
                class="layout-mobile-menu-item"
                :class="{ 'layout-mobile-menu-actions-start': index === 0 }"
            />
        </ul>
    </nav>
</template>
