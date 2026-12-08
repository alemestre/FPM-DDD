import type { AdministratorResponseDto as Administrator } from '@fpm/contracts';
import type { EntitySpecs } from '../../../shared/CRUD/crud';

/** Rubrique administrateurs, partagée par la liste, la fiche et le formulaire. */
export const ADMINISTRATOR_SPECS: EntitySpecs<Administrator> = {
    name: 'administrateur',
    key: ['firstName', 'lastName'],
    gender: 'M',
    basePath: 'administrateurs'
};

export interface AdministratorStatus {
    readonly label: string;
    readonly badgeClass: string;
}

/**
 * Statut affiché : un compte désactivé est « Inactif » ; sinon, tant que l'administrateur invité n'a pas
 * choisi son mot de passe (e-mail non vérifié), son invitation est en attente et il ne peut pas se connecter.
 */
export const administratorStatus = ({
    isActive,
    emailVerified
}: Administrator): AdministratorStatus => {
    if (!isActive) return { label: 'Inactif', badgeClass: 'text-bg-secondary' };
    if (!emailVerified) return { label: 'Invitation en attente', badgeClass: 'text-bg-warning' };
    return { label: 'Actif', badgeClass: 'text-bg-success' };
};
