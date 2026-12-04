<script setup lang="ts">
import AdminListCard from '@/admin/components/common/AdminListCard.vue'
import RowActions from '@/admin/components/common/RowActions.vue'
import UserDialog from '@/admin/components/partner/UserDialog.vue'
import UserEditDialog from '@/admin/components/user/UserEditDialog.vue'
import { tableDefaults } from '@/admin/config/table'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { useEditDialog } from '@/admin/composables/useEditDialog'
import { useAuthStore } from '@/store/auth'
import { usePartnerStore } from '@/store/partner'
import { useUsersStore } from '@/store/users'
import type { User, UserCreatePayload, UserUpdatePayload } from '@/types'
import { onMounted } from 'vue'

const authStore = useAuthStore()
const partnerStore = usePartnerStore()
const usersStore = useUsersStore()
const { run, confirmDelete } = useAdminFeedback()
const { visible, selected, saving, openEdit, save } = useEditDialog<User>()
const {
    visible: createVisible,
    saving: createSaving,
    openCreate: openCreateUser,
    save: saveCreateUser
} = useEditDialog<UserCreatePayload>()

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

function istSuperadmin(user: User | null): boolean {
    return user !== null && authStore.isSuperadmin && istEigenerAccount(user)
}

function partnerName(partnerIds: number[]): string {
    if (partnerIds.length === 0) return '-'
    return partnerIds.map((partnerId) => partnerStore.items.find((partner) => partner.id === partnerId)?.name ?? `Partner #${partnerId}`).join(', ')
}

function rollenName(user: User): string {
    if (istSuperadmin(user)) return 'Superadmin'
    return user.admin ? 'Administrator' : 'Nutzer'
}

function onSave(payload: UserUpdatePayload): void {
    const user = selected.value
    if (!user) return

    void save(() => run(() => usersStore.update(user.id, payload), 'Nutzer wurde aktualisiert.'))
}

function onCreateUser(payload: UserCreatePayload): void {
    void saveCreateUser(() => run(() => usersStore.create(payload), `Nutzer „${payload.username}" wurde hinzugefügt.`))
}

function onDelete(user: User): void {
    confirmDelete(`Möchtest du den Nutzer „${user.username}" wirklich löschen?`, () => usersStore.remove(user.id), 'Nutzer wurde gelöscht.')
}
</script>

<template>
    <AdminListCard titel="Nutzer" :create-label="authStore.isSuperadmin ? 'Nutzer hinzufügen' : undefined" @create="openCreateUser" @search="onSearch">
        <DataTable v-bind="tableDefaults" :value="usersStore.items" :loading="usersStore.loading">
            <template #empty>Keine Nutzer vorhanden.</template>

            <Column field="username" header="Benutzername" />

            <Column header="Name">
                <template #body="{ data }: { data: User }">{{ [data.vorname, data.nachname].filter(Boolean).join(' ') || '-' }}</template>
            </Column>

            <Column field="email" header="E-Mail" />

            <Column header="Partner">
                <template #body="{ data }: { data: User }">{{ partnerName(data.partner_ids) }}</template>
            </Column>

            <Column header="Rolle">
                <template #body="{ data }: { data: User }">{{ rollenName(data) }}</template>
            </Column>

            <Column class="w-0 whitespace-nowrap">
                <template #header><span class="sr-only">Aktionen</span></template>
                <template #body="{ data }: { data: User }">
                    <RowActions :bezeichnung="data.username" :deletable="!istEigenerAccount(data)" @edit="openEdit(data)" @delete="onDelete(data)"></RowActions>
                </template>
            </Column>
        </DataTable>
    </AdminListCard>

    <UserEditDialog
        v-model:visible="visible"
        :user="selected"
        :partners="partnerStore.items"
        :is-superadmin="authStore.isSuperadmin"
        :is-superadmin-user="istSuperadmin(selected)"
        :saving="saving"
        @save="onSave"
    />

    <UserDialog
        v-if="authStore.isSuperadmin"
        v-model:visible="createVisible"
        :partner="null"
        :partners="partnerStore.items"
        :saving="createSaving"
        @save="onCreateUser"
    />
</template>
