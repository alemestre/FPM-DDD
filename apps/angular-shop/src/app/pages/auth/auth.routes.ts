import { AuthLayout } from '../../layout/auth/auth-layout';
import { Login } from './login/login';
import { Register } from './register/register';
import { ForgotPassword } from './forgot-password/forgot-password';
import { ResetPassword } from './reset-password/reset-password';
import { VerifyEmail } from './verify-email/verify-email';

export const authRoutes = {
    path: '',
    component: AuthLayout,
    children: [
        {
            path: 'login',
            component: Login,
            data: { breadcrumb: 'Connexion' }
        },
        {
            path: 'register',
            component: Register,
            data: { breadcrumb: 'Inscription' }
        },
        {
            path: 'mot-de-passe-oublie',
            component: ForgotPassword,
            data: { breadcrumb: 'Mot de passe oublié' }
        },
        {
            path: 'reinitialiser-mot-de-passe',
            component: ResetPassword,
            data: { breadcrumb: 'Réinitialiser mot de passe' }
        },
        {
            // Lien envoyé par l'API dans l'e-mail de vérification : /verifier-email?token=…
            path: 'verifier-email',
            component: VerifyEmail,
            data: { breadcrumb: 'Vérification de l’e-mail' }
        }
    ]
};
