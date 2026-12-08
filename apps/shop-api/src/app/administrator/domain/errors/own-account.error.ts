/**
 * Raised when an administrator tries to delete or deactivate their own account:
 * the last admin could otherwise lock everyone out. The interface layer answers with HTTP 409.
 */
export class OwnAccountError extends Error {
    constructor() {
        super('Vous ne pouvez pas supprimer ou désactiver votre propre compte');
        this.name = 'OwnAccountError';
    }
}
