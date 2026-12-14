<template>
    <div class="termin-details-page">
        <div v-if="loading" class="loading-state" role="status">
            <ProgressSpinner />
            <p>Daten werden geladen...</p>
        </div>

        <Message v-else-if="error" severity="error" :closable="false">{{ error }}</Message>

        <div v-else-if="termin" class="detail-shell">
            <div>
                <Button icon="pi pi-home" class="mb-4 self-start mr-3" rounded @click="router.push('/')"></Button>
                <Button label="Zurück" icon="pi pi-arrow-left" text class="mb-4 self-start" @click="router.back()" />
            </div>

            <Card class="detail-card">
                <template #header>
                    <div class="hero-image-wrapper">
                        <img v-if="heroImage" :src="heroImage" alt="" class="hero-image" @error="onHeroImageError" />
                        <div v-else class="hero-image hero-image--placeholder" aria-hidden="true"></div>
                        <div class="hero-overlay" :class="{ 'hero-overlay--placeholder': !heroImage }">
                            <div class="hero-content">
                                <div class="hero-badges" v-if="termin.veranstaltung?.kategorie">
                                    <Tag
                                        v-for="kategorie in termin.veranstaltung.kategorie ?? []"
                                        :key="kategorie.id"
                                        :value="kategorie.name"
                                        rounded
                                    />
                                    <Tag v-if="!termin.veranstaltung.kategorie?.length" value="Veranstaltung" rounded />
                                    <Tag v-if="termin.veranstaltung?.kostenlos" value="Eintritt frei" severity="success" rounded />
                                    <Tag v-else value="Kostenpflichtig" severity="warning" rounded />
                                </div>
                                <div class="hero-title-row">
                                    <div>
                                        <h1 class="hero-title">{{ termin.veranstaltung?.titel }}</h1>
                                        <p v-if="termin.veranstaltung?.untertitel" class="hero-subtitle">{{ termin.veranstaltung.untertitel }}</p>
                                    </div>
                                    <div class="hero-date-pill">
                                        <i class="pi pi-calendar"></i>
                                        <span>{{ formatTerminRange(termin) }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </template>

                <template #content>
                    <div class="detail-grid">
                        <section class="info-section">
                            <h2>Details</h2>
                            <div class="info-list">
                                <div class="info-item">
                                    <i class="pi pi-calendar"></i>
                                    <div>
                                        <strong>Datum</strong>
                                        <span>{{ formatTerminRange(termin) }}</span>
                                    </div>
                                </div>
                                <div class="info-item">
                                    <i class="pi pi-map-marker"></i>
                                    <div>
                                        <strong>Ort</strong>
                                        <span>{{ termin.veranstaltung?.ort?.bezeichnung }}</span>
                                        <span>{{ termin.veranstaltung?.ort?.adresse?.strasse }}</span>
                                        <span>{{ termin.veranstaltung?.ort?.adresse?.plz }} {{ termin.veranstaltung?.ort?.adresse?.ort }}</span>
                                    </div>
                                </div>
                                <div class="info-item">
                                    <i class="pi pi-user"></i>
                                    <div>
                                        <strong>Veranstalter</strong>
                                        <span>{{ termin.veranstaltung?.veranstalter?.bezeichnung || 'Nicht angegeben' }}</span>
                                    </div>
                                </div>
                                <div class="info-item">
                                    <i class="pi pi-ticket"></i>
                                    <div>
                                        <strong>Eintritt</strong>
                                        <span>{{ termin.veranstaltung?.kostenlos ? 'Kostenlos' : 'Kostenpflichtig' }}</span>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section class="info-section">
                            <h2>Beschreibung</h2>
                            <p class="description-text">{{ termin.veranstaltung.info || 'Für diese Veranstaltung ist noch keine Beschreibung verfügbar.' }}</p>
                            <p v-if="termin.info" class="description-text mt-4">{{ termin.info }}</p>


                            <template v-if="relatedTermine.length">
                                <Divider />
                                <h3>Weitere Termine dieser Veranstaltung</h3>
                                <div class="related-list">
                                    <template v-for="item in relatedTermine" :key="item.id">
                                        <router-link :to="detailLink(item)" alt="Details">
                                            <Card class="cursor-pointer related-card">
                                                <template #content>
                                                    <div class="related-card-content">
                                                        <strong>{{ formatTerminRange(item) }}</strong>
                                                        <Button as="router-link" :to="detailLink(item)" label="Details" size="small" text :aria-label="`Details zum Termin am ${formatTerminRange(item)}`" />
                                                    </div>
                                                </template>
                                            </Card>
                                        </router-link>
                                    </template>
                                </div>
                            </template>
                        </section>
                    </div>
                </template>
            </Card>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ApiError } from '@/services/api/ApiError'
import { fetchAllResourceItems, fetchAllResourceItemsUnpaged } from '@/services/api/resourceCollection'
import { terminService } from '@/services/terminService'
import type { Termin } from '@/types'
import { formatTerminRange } from '@/utils/date'
import { toUrlFriendly } from '@/utils/url'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const termin = ref<Termin | null>(null)
const relatedTermine = ref<Termin[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const terminId = computed(() => Number(route.params.id))
const imageFailed = ref(false)
const useThumbnail = ref(false)

// Platzhalter, wenn kein Bild hinterlegt ist oder es nicht geladen werden kann
const heroImage = computed(() => {
    const veranstaltung = termin.value?.veranstaltung
    if (imageFailed.value) return null
    if (useThumbnail.value) return veranstaltung?.thumbnail_url ?? null
    return veranstaltung?.picture_url || veranstaltung?.thumbnail_url || null
})

function onHeroImageError(): void {
    const veranstaltung = termin.value?.veranstaltung
    if (!useThumbnail.value && veranstaltung?.picture_url && veranstaltung.thumbnail_url) {
        useThumbnail.value = true
        return
    }

    imageFailed.value = true
}

function detailLink(item: Termin): string {
    return `/termin/${item.id}/${toUrlFriendly(item.veranstaltung.titel) || 'termin'}`
}

async function loadRelatedTermine(selected: Termin): Promise<void> {
    try {
        const termine = await fetchAllResourceItemsUnpaged(terminService.getTermine, { veranstaltung: selected.veranstaltung.id })
        relatedTermine.value = termine.filter((item) => item.id !== selected.id)
    } catch {
        relatedTermine.value = []
    }
}

async function loadTerminDetails(): Promise<void> {
    loading.value = true
    error.value = null
    relatedTermine.value = []
    imageFailed.value = false
    useThumbnail.value = false

    try {
        termin.value = await terminService.getTerminById(terminId.value)
        void loadRelatedTermine(termin.value)
    } catch (err) {
        termin.value = null
        error.value = err instanceof ApiError && err.status === 404 ? 'Der angeforderte Termin konnte nicht gefunden werden.' : 'Die Termin-Details konnten nicht geladen werden.'
    } finally {
        loading.value = false
    }
}

onMounted(() => {
    void loadTerminDetails()
})

watch(terminId, () => {
    void loadTerminDetails()
})
</script>

<style scoped>
.termin-details-page {
    padding: 1.5rem;
}

.detail-shell {
    display: flex;
    flex-direction: column;
}

.detail-card {
    overflow: hidden;
}

.hero-image-wrapper {
    position: relative;
    min-height: 16rem;
}

.hero-image.hero-image--placeholder {
    background: var(--p-content-hover-background);
    height: 16rem;
}

.hero-image {
    width: 100%;
    height: 24rem;
    object-fit: cover;
    display: block;
}

.hero-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(0, 0, 0, 0.62) 0%, rgba(0, 0, 0, 0.22) 100%);
    display: flex;
    align-items: flex-end;
}

.hero-overlay--placeholder {
    background: transparent;
}

.hero-overlay--placeholder .hero-content,
.hero-overlay--placeholder .hero-title,
.hero-overlay--placeholder .hero-date-pill {
    color: var(--p-text-color);
}

.hero-overlay--placeholder .hero-date-pill {
    background: var(--p-content-background);
}


.hero-content {
    padding: 2rem;
    color: white;
    max-width: 60rem;
}

.hero-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
}

.hero-title-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 1rem;
}

.hero-title {
    margin: 0;
    font-size: clamp(1.6rem, 2.2vw, 2.4rem);
    line-height: 1.2;
    color: white;
}

.hero-subtitle {
    margin: 0.5rem 0 0;
    font-size: 1rem;
    opacity: 0.9;
}

.hero-date-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.6rem 0.9rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(8px);
    color: white;
    font-weight: 600;
    white-space: nowrap;
}

.detail-grid {
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    gap: 1.5rem;
    padding: 1.25rem 0 0;
}

.info-section {
    background: var(--p-content-background);
    border: 1px solid var(--p-content-border-color);
    border-radius: 12px;
    padding: 1.25rem;
}

.info-section h2,
.info-section h3 {
    margin-top: 0;
    margin-bottom: 1rem;
}

.info-list {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
}

.info-item {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
}

.info-item i {
    margin-top: 0.2rem;
    color: var(--p-primary-color);
}

.info-item strong,
.info-item span {
    display: block;
}

.info-item span {
    color: var(--p-text-muted-color);
    margin-top: 0.2rem;
}

.description-text {
    line-height: 1.7;
    margin: 0;
    white-space: pre-line;
}

.related-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.related-card {
    border: 1px solid var(--p-content-border-color);
}

.related-card-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
}

.related-card-content p {
    margin: 0.25rem 0 0;
    color: var(--p-text-muted-color);
}

.muted-text {
    color: var(--p-text-muted-color);
    margin: 0;
}

@media (max-width: 900px) {
    .detail-grid {
        grid-template-columns: 1fr;
    }

    .hero-title-row {
        flex-direction: column;
        align-items: flex-start;
    }
}
</style>
