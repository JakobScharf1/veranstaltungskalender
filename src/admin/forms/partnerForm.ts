import type { FormErrors, Partner, PartnerForm, PartnerUpdatePayload, User, UserCreatePayload, UserEditForm, UserForm, UserUpdatePayload } from '@/types'
import { isBlank, isValidEmail, MIN_PASSWORT_LAENGE, PFLICHTFELD } from './validation'

export function createPartnerForm(item: Partner | null): PartnerForm {
    return {
        name: item?.name ?? '',
        veranstalter: item?.veranstalter.map((v) => v.id) ?? [],
        orte: item?.orte.map((o) => o.id) ?? []
    }
}

export function validatePartnerForm(form: PartnerForm): FormErrors<PartnerForm> {
    return isBlank(form.name) ? { name: PFLICHTFELD } : {}
}

export function toPartnerPayload(form: PartnerForm): PartnerUpdatePayload {
    return { ...form, name: form.name.trim() }
}

export function createUserForm(): UserForm {
    return { username: '', email: '', vorname: '', nachname: '', admin: false, password: '' }
}

export function validateUserForm(form: UserForm): FormErrors<UserForm> {
    const errors: FormErrors<UserForm> = {}
    if (isBlank(form.username)) errors.username = PFLICHTFELD
    if (!isValidEmail(form.email)) errors.email = 'Bitte eine gültige E-Mail-Adresse eingeben.'
    if (form.password.length < MIN_PASSWORT_LAENGE) errors.password = `Mindestens ${MIN_PASSWORT_LAENGE} Zeichen.`
    return errors
}

export function toUserPayload(form: UserForm, partnerIds: number[]): UserCreatePayload {
    return {
        ...form,
        username: form.username.trim(),
        email: form.email.trim(),
        partner_ids: [...partnerIds]
    }
}

export function createUserEditForm(user: User | null): UserEditForm {
    return {
        email: user?.email ?? '',
        vorname: user?.vorname ?? '',
        nachname: user?.nachname ?? '',
        admin: user?.admin ?? false,
        partner_ids: [...(user?.partner_ids ?? [])]
    }
}

export function validateUserEditForm(form: UserEditForm): FormErrors<UserEditForm> {
    return isValidEmail(form.email) ? {} : { email: 'Bitte eine gültige E-Mail-Adresse eingeben.' }
}

export function toUserUpdatePayload(form: UserEditForm): UserUpdatePayload {
    return {
        email: form.email.trim(),
        vorname: form.vorname.trim() || null,
        nachname: form.nachname.trim() || null,
        admin: form.admin,
        partner_ids: [...form.partner_ids]
    }
}
