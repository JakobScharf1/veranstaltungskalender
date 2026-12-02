<script setup lang="ts">
import AdminListCard from '@/admin/components/common/AdminListCard.vue'
import RowActions from '@/admin/components/common/RowActions.vue'
import UserEditDialog from '@/admin/components/user/UserEditDialog.vue'
import { tableDefaults } from '@/admin/config/table'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { useEditDialog } from '@/admin/composables/useEditDialog'
import { useAuthStore } from '@/store/auth'
import { usePartnerStore } from '@/store/partner'
import { useUsersStore } from '@/store/users'
import type { User, UserUpdatePayload } from '@/types'
import { onMounted } from 'vue'

const authStore = useAuthStore()
const partnerStore = usePartnerStore()
const usersStore = useUsersStore()
const { run, confirmDelete } = useAdminFeedback()
const { visible, selected, saving, openEdit, save } = useEditDialog<User>()

onMounted(() => {
    void run(() => usersStore.load())
    if (authStore.isSuperadmin) void run(() => partnerStore.load())
})

function onSearch(query: string): void {
    void usersStore.search(query)
}

function istEigenerAccount(user: User): boolean {
    return user.id === authStore.user?.id
}

function partnerName(partnerId: number | null): string {
    if (partnerId === null) return '-'
    return partnerStore.items.find((partner) => partner.id === partnerId)?.name ?? `Partner #${partnerId}`
}

function rollenName(user: User): string {
    if (authStore.isSuperadmin && istEigenerAccount(user)) return 'Superadmin'
    return user.admin ? 'Partner-Admin' : 'Nutzer'
}

function onSave(payload: UserUpdatePayload): void {
    const user = selected.value
    if (!user) return

    void save(() => run(() => usersStore.update(user.id, payload), 'Nutzer wurde aktualisiert.'))
}

function onActivate(user: User): void {
    void run(() => usersStore.activate(user.id), `Nutzer „${user.username}" wurde freigeschaltet.`)
}

function onDelete(user: User): void {
    confirmDelete(`Möchtest du den Nutzer „${user.username}" wirklich löschen?`, () => usersStore.remove(user.id), 'Nutzer wurde gelöscht.')
}
</script>

<template>
    <AdminListCard titel="Nutzer" @search="onSearch">
        <DataTable v-bind="tableDefaults" :value="usersStore.items" :loading="usersStore.loading">
            <template #empty>Keine Nutzer vorhanden.</template>

            <Column field="username" header="Benutzername" />

            <Column header="Name">
                <template #body="{ data }: { data: User }">{{ [data.vorname, data.nachname].filter(Boolean).join(' ') || '-' }}</template>
            </Column>

            <Column field="email" header="E-Mail" />

            <Column header="Partner">
                <template #body="{ data }: { data: User }">{{ partnerName(data.partner_id) }}</template>
            </Column>

            <Column header="Rolle">
                <template #body="{ data }: { data: User }">{{ rollenName(data) }}</template>
            </Column>

            <Column class="w-0 whitespace-nowrap">
                <template #header><span class="sr-only">Aktionen</span></template>
                <template #body="{ data }: { data: User }">
                    <RowActions :bezeichnung="data.username" :deletable="!istEigenerAccount(data)" @edit="openEdit(data)" @delete="onDelete(data)">
                        <Button
                            v-if="!istEigenerAccount(data)"
                            v-tooltip.top="'Nutzer freischalten'"
                            icon="pi pi-check-circle"
                            outlined
                            rounded
                            severity="success"
                            :aria-label="`Nutzer ${data.username} freischalten`"
                            @click="onActivate(data)"
                        />
                    </RowActions>
                </template>
            </Column>
        </DataTable>
    </AdminListCard>

    <UserEditDialog
        v-model:visible="visible"
        :user="selected"
        :partners="partnerStore.items"
        :is-superadmin="authStore.isSuperadmin"
        :saving="saving"
        @save="onSave"
    />
</template>
