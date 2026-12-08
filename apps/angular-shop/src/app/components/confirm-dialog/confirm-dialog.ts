import { ChangeDetectionStrategy, Component, inject, InjectionToken } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

export interface ConfirmOptions {
    title: string;
    message: string;
    /** Libellé du bouton de confirmation. « Supprimer » par défaut. */
    confirmLabel?: string;
}

// NgbModalRef ne sait pas renseigner des inputs signal : les options passent par l'injecteur de la fenêtre.
export const CONFIRM_OPTIONS = new InjectionToken<ConfirmOptions>('CONFIRM_OPTIONS');

/** Fenêtre de confirmation d'une action destructive. S'ouvre avec ConfirmDialogService. */
@Component({
    selector: 'app-confirm-dialog',
    templateUrl: './confirm-dialog.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConfirmDialog {
    protected readonly modal = inject(NgbActiveModal);
    protected readonly options = inject(CONFIRM_OPTIONS);
}
