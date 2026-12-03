<script setup lang="ts">
import AdminListCard from '@/admin/components/common/AdminListCard.vue'
import FormField from '@/admin/components/common/FormField.vue'
import { toStammdatenOption } from '@/admin/config/options'
import { useAdminFeedback } from '@/admin/composables/useAdminFeedback'
import { partnerService } from '@/services/partnerService'
import type { SelectOption } from '@/types'
import { computed, onMounted, ref } from 'vue'

const { run } = useAdminFeedback()
const partnerId = Number(import.meta.env.VITE_PARTNER_ID)
const partnerIdIsValid = Number.isSafeInteger(partnerId) && partnerId > 0

const partnerName = ref('')
const configError = ref('')
const isLoading = ref(false)
const isLoaded = ref(false)
const savingVeranstalter = ref(false)
const savingOrte = ref(false)
const veranstalterIds = ref<number[]>([])
const ortIds = ref<number[]>([])
const veranstalterOptions = ref<SelectOption[]>([])
const ortOptions = ref<SelectOption[]>([])

const partnerLabel = computed(() => partnerName.value || `Partner #${partnerId}`)

onMounted(() => {
    void run(loadConfiguration)
})

async function loadConfiguration(): Promise<void> {
    if (!partnerIdIsValid) {
        configError.value = 'Die Partner-ID ist nicht korrekt in VITE_PARTNER_ID konfiguriert.'
        return
    }

    isLoading.value = true
    try {
        const [partner, veranstalter, orte] = await Promise.all([
            partnerService.getPartnerById(partnerId),
            partnerService.getAllVeranstalter(),
            partnerService.getAllOrte()
        ])

        partnerName.value = partner.name
        veranstalterIds.value = partner.veranstalter.map((item) => item.id)
        ortIds.value = partner.orte.map((item) => item.id)
        veranstalterOptions.value = veranstalter.map(toStammdatenOption)
        ortOptions.value = orte.map(toStammdatenOption)
        isLoaded.value = true
    } finally {
        isLoading.value = false
    }
}

async function saveVeranstalter(): Promise<void> {
    savingVeranstalter.value = true
    try {
        await run(
            () => partnerService.syncVeranstalter(partnerId, veranstalterIds.value),
            'Die Veranstalter-Zuordnungen wurden gespeichert.'
        )
    } finally {
        savingVeranstalter.value = false
    }
}

async function saveOrte(): Promise<void> {
    savingOrte.value = true
    try {
        await run(
            () => partnerService.syncOrte(partnerId, ortIds.value),
            'Die Orte-Zuordnungen wurden gespeichert.'
        )
    } finally {
        savingOrte.value = false
    }
}
</script>

<template>
    <AdminListCard titel="Konfiguration" :useSearch="false">
        <Message v-if="configError" severity="error" :closable="false">{{ configError }}</Message>

        <template v-else>
            <p class="mt-0 mb-4 text-muted-color">
                Einstellungen für {{ partnerLabel }}. Wähle die zugeordneten Veranstalter und Orte aus.
            </p>

            <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <section class="rounded-xl border border-surface p-4" aria-labelledby="konfiguration-veranstalter">
                    <h2 id="konfiguration-veranstalter" class="mt-0 mb-4 text-lg font-semibold">Veranstalter</h2>
                    <FormField id="konfiguration-veranstalter-auswahl" label="Zugeordnete Veranstalter">
                        <MultiSelect
                            v-model="veranstalterIds"
                            input-id="konfiguration-veranstalter-auswahl"
                            :options="veranstalterOptions"
                            option-label="label"
                            option-value="value"
                            :loading="isLoading"
                            :disabled="isLoading || savingVeranstalter || !isLoaded"
                            :virtual-scroller-options="{ itemSize: 38 }"
                            display="chip"
                            filter
                            placeholder="Veranstalter auswählen"
                            fluid
                        />
                    </FormField>
                    <div class="flex justify-end">
                        <Button
                            label="Veranstalter speichern"
                            icon="pi pi-check"
                            :loading="savingVeranstalter"
                            :disabled="isLoading || savingOrte || !isLoaded"
                            @click="saveVeranstalter"
                        />
                    </div>
                </section>

                <section class="rounded-xl border border-surface p-4" aria-labelledby="konfiguration-orte">
                    <h2 id="konfiguration-orte" class="mt-0 mb-4 text-lg font-semibold">Orte</h2>
                    <FormField id="konfiguration-orte-auswahl" label="Zugeordnete Orte">
                        <MultiSelect
                            v-model="ortIds"
                            input-id="konfiguration-orte-auswahl"
                            :options="ortOptions"
                            option-label="label"
                            option-value="value"
                            :loading="isLoading"
                            :disabled="isLoading || !isLoaded"
                            :virtual-scroller-options="{ itemSize: 38 }"
                            display="chip"
                            filter
                            placeholder="Orte auswählen"
                            fluid
                        />
                    </FormField>
                    <div class="flex justify-end">
                        <Button
                            label="Orte speichern"
                            icon="pi pi-check"
                            :loading="savingOrte"
                            :disabled="isLoading || !isLoaded"
                            @click="saveOrte"
                        />
                    </div>
                </section>
            </div>
        </template>
    </AdminListCard>
</template>
