import { AbstractVerifyToken } from '../../../shared/abstract-verify-token';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PASSWORD_PAGE_TEXTS, passwordPageModeOf } from './password-page';
import { ResetPasswordForm } from './form/reset-password-form';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

/**
 * Page ouverte depuis un lien d'e-mail : /reinitialiser-mot-de-passe?token=… (« Mot de passe oublié »)
 * ou /admin/definir-mot-de-passe?token=… (invitation d'un administrateur). Voir `password-page.ts`.
 */
@Component({
    selector: 'app-reset-password',
    imports: [ResetPasswordForm, RouterLink],
    templateUrl: './reset-password.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPassword extends AbstractVerifyToken {
    protected readonly route = inject(ActivatedRoute);
    protected readonly texts = PASSWORD_PAGE_TEXTS[passwordPageModeOf(this.route.snapshot.data)];

    protected verifyToken(token: string): Observable<void> {
        return this.authService.verifyForgotPasswordToken(token);
    }
}
