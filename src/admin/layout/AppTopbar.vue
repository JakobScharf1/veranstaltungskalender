<script setup lang="ts">
import TerminDialog from '@/admin/components/termin/TerminDialog.vue'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { useEditDialog } from '@/admin/composables/useEditDialog'
import { toTerminCreatePayload } from '@/admin/forms/terminForm'
import { toTerminSerieCreatePayload } from '@/admin/forms/terminSeries'
import { useLayout } from '@/admin/layout/composables/layout'
import { terminService } from '@/services/terminService'
import { useAuthStore } from '@/store/auth'
import type { Termin, TerminSavePayload } from '@/types'
import Popover from 'primevue/popover'
import { useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const { toggleMenu, toggleDarkMode, isDarkTheme } = useLayout()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { run } = useAdminFeedback()
const {
    visible: terminDialogVisible,
    saving: terminSaving,
    openCreate: openTerminDialog,
    save: saveTermin
} = useEditDialog<Termin>()

const profilePopover = useTemplateRef<InstanceType<typeof Popover>>('profilePopover')

function toggleProfilePopover(event: Event): void {
    profilePopover.value?.toggle(event)
}

function openProfil(): void {
    profilePopover.value?.hide()
    void router.push({ name: 'profil' })
}

async function logout(): Promise<void> {
    await authStore.logout()
    void router.push('/')
}

function onSaveTermin({ form, isSerie }: TerminSavePayload): void {
    const eventId = form.veranstaltung
    const action = isSerie
        ? () => terminService.createSerie(toTerminSerieCreatePayload(form))
        : () => terminService.createTermin(toTerminCreatePayload(form))
    const successMessage = isSerie ? 'Terminserie wurde angelegt.' : 'Termin wurde angelegt.'

    void saveTermin(async () => {
        const saved = await run(action, successMessage)
        if (saved && eventId !== null && eventId !== undefined) {
            const eventQuery = { veranstaltung: String(eventId) }
            if (route.name === 'termine' && route.query.veranstaltung === eventQuery.veranstaltung) {
                await router.replace({ name: 'termine', query: { ...eventQuery, refresh: String(Date.now()) } })
            } else {
                await router.push({ name: 'termine', query: eventQuery })
            }
        }
        return saved
    })
}
</script>

<template>
    <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button type="button" class="layout-menu-button layout-topbar-action" aria-label="Menü umschalten" @click="toggleMenu">
                <i class="pi pi-bars"></i>
            </button>
            <router-link to="/" class="layout-topbar-logo">
                <img src="/images/logo.png" alt="" class="h-11 w-auto" />
                <span class="text-lg">Veranstaltungsverwaltung</span>
            </router-link>
        </div>

        <div class="layout-topbar-actions">
            <div class="layout-config-menu">
                <button type="button" class="layout-topbar-action bg-primary hover:bg-primary-600" aria-label="Termin hinzufügen" @click="openTerminDialog">
                    <i class="pi pi-calendar-plus" aria-hidden="true"></i>
                </button>
                <button type="button" class="layout-topbar-action" :aria-label="isDarkTheme ? 'Helles Design' : 'Dunkles Design'" @click="toggleDarkMode">
                    <i :class="['pi', { 'pi-moon': isDarkTheme, 'pi-sun': !isDarkTheme }]"></i>
                </button>
            </div>

            <button
                type="button"
                aria-label="Weitere Aktionen"
                class="layout-topbar-menu-button layout-topbar-action"
                v-styleclass="{ selector: '@next', enterFromClass: 'hidden', enterActiveClass: 'p-anchored-overlay-enter-active', leaveToClass: 'hidden', leaveActiveClass: 'p-anchored-overlay-leave-active', hideOnOutsideClick: true }"
            >
                <i class="pi pi-ellipsis-v"></i>
            </button>

            <div class="layout-topbar-menu hidden lg:block">
                <div class="layout-topbar-menu-content">
                    <button type="button" class="layout-topbar-action" aria-haspopup="true" @click="toggleProfilePopover">
                        <i class="pi pi-user"></i>
                        <span>Profil</span>
                    </button>

                    <Popover ref="profilePopover">
                        <div class="flex flex-col gap-3 p-2 w-48">
                            <div class="flex flex-col gap-1">
                                <span class="font-semibold text-sm">{{ authStore.user?.username }}</span>
                                <span class="text-xs text-surface-500">{{ authStore.rolle === 'superadmin' ? 'Superadmin' : authStore.isAdmin ? 'Admin' : 'Benutzer' }}</span>
                            </div>
                            <Button label="Mein Profil" icon="pi pi-user-edit" text size="small" @click="openProfil" />
                            <Button label="Logout" icon="pi pi-sign-out" severity="danger" text size="small" @click="logout" />
                        </div>
                    </Popover>
                </div>
            </div>
        </div>
    </div>

    <TerminDialog
        v-model:visible="terminDialogVisible"
        :item="null"
        :saving="terminSaving"
        @save="onSaveTermin"
    />
</template>
