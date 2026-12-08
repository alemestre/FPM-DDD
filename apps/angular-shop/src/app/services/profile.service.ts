import type {
    ApiResponseDto,
    CustomerProfileRequestDto,
    CustomerProfileResponseDto as Profile
} from '@fpm/contracts';
import { environment } from '../../environments/environment';
import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CONSTANTS } from '../shared/constant';
import { map, Observable, tap } from 'rxjs';

/** Champs modifiables du profil : l'API refuse `id` et `email` (400). L'adresse se remplace, elle ne se supprime pas. */
export type UpdateProfilePayload = Partial<CustomerProfileRequestDto>;

export type UpdatePasswordPayload = {
    readonly currentPassword: string;
    readonly newPassword: string;
};

@Injectable({
    providedIn: 'root'
})
export class ProfileService {
    protected httpClient = inject(HttpClient);
    private _apiUrl = environment.apiUrl;

    /** Profil du client connecté : `null` tant qu'il n'est pas chargé. Toute la page profil lit ce signal. */
    private readonly _profile = signal<Profile | null>(null);
    readonly profile = this._profile.asReadonly();

    /** Charge le profil dans `profile`. */
    getProfile(): Observable<Profile> {
        // On vide d'abord : un autre compte connecté dans ce navigateur ne doit pas voir l'ancien profil.
        this._profile.set(null);
        // Une réponse 401/404 arrive ici comme une erreur de l'Observable, pas comme une réponse vide.
        return this.httpClient
            .get<ApiResponseDto<Profile>>(`${this._apiUrl}/${CONSTANTS.API_END_POINTS.PROFILE}`, {
                withCredentials: true
            })
            .pipe(
                map((response) => response.data),
                tap((profile) => this._profile.set(profile))
            );
    }

    /** Enregistre les modifications et remplace `profile` par la version renvoyée par l'API. */
    updateProfile(updatedprofile: UpdateProfilePayload): Observable<Profile> {
        return this.httpClient
            .patch<ApiResponseDto<Profile>>(
                `${this._apiUrl}/${CONSTANTS.API_END_POINTS.PROFILE}`,
                updatedprofile,
                {
                    withCredentials: true
                }
            )
            .pipe(
                map((response) => response.data),
                tap((profile) => this._profile.set(profile))
            );
    }

    /** 204 sans contenu ; un mot de passe actuel incorrect répond 400 avec un message à afficher. */
    updatePassword(updatePasswordPayload: UpdatePasswordPayload): Observable<void> {
        return this.httpClient.patch<void>(
            `${this._apiUrl}/${CONSTANTS.API_END_POINTS.PASSWORD}`,
            updatePasswordPayload,
            {
                withCredentials: true
            }
        );
    }
}
