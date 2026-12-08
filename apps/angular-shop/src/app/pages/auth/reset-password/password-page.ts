import type { Data } from '@angular/router';

/**
 * Variantes de la page du mot de passe, ouverte depuis un lien d'e-mail :
 * - `reset` : /reinitialiser-mot-de-passe, après « Mot de passe oublié » ;
 * - `setup` : /admin/definir-mot-de-passe, premier mot de passe d'un administrateur invité.
 * Même formulaire et même API (jeton de réinitialisation) : seuls les textes et la connexion changent.
 */
export type PasswordPageMode = 'reset' | 'setup';

export interface PasswordPageTexts {
    readonly title: string;
    readonly intro: string;
    readonly success: string;
    readonly loginUrl: string;
    readonly invalidLinkHint: string;
}

export const PASSWORD_PAGE_TEXTS: Record<PasswordPageMode, PasswordPageTexts> = {
    reset: {
        title: 'Nouveau mot de passe',
        intro: 'Choisissez le nouveau mot de passe de votre compte.',
        success: 'Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.',
        loginUrl: '/login',
        invalidLinkHint:
            "Les liens de réinitialisation sont valables 1 heure et ne servent qu'une fois."
    },
    setup: {
        title: 'Choisir votre mot de passe',
        intro: 'Choisissez le mot de passe de votre compte administrateur.',
        success: 'Votre mot de passe est enregistré. Vous pouvez maintenant vous connecter.',
        loginUrl: '/admin/login',
        invalidLinkHint: "Ce lien est valable 1 heure et ne sert qu'une fois."
    }
};

/** Variante portée par la route (`data: { passwordPage: 'setup' }`) ; `reset` par défaut. */
export const passwordPageModeOf = (data: Data): PasswordPageMode =>
    data['passwordPage'] === 'setup' ? 'setup' : 'reset';
