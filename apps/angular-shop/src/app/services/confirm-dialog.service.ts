import {
    CONFIRM_OPTIONS,
    ConfirmDialog,
    ConfirmOptions
} from '../components/confirm-dialog/confirm-dialog';
import { inject, Injectable, Injector } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
    private readonly modalService = inject(NgbModal);
    private readonly injector = inject(Injector);

    /** `true` si l'utilisateur confirme, `false` s'il annule ou ferme la fenêtre. */
    confirm(options: ConfirmOptions): Promise<boolean> {
        const modalRef = this.modalService.open(ConfirmDialog, {
            centered: true,
            ariaLabelledBy: 'confirm-dialog-title',
            injector: Injector.create({
                providers: [{ provide: CONFIRM_OPTIONS, useValue: options }],
                parent: this.injector
            })
        });
        return modalRef.result.then(
            (confirmed: unknown) => confirmed === true,
            () => false
        );
    }
}
