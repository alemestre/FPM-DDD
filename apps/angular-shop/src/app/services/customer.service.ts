import type { ApiResponseDto, CustomerListQueryDto, AdminCustomerResponseDto as Customer } from '@fpm/contracts';
import { AdminEntityService } from '../shared/abstract-entity.service';
import { httpResource } from '@angular/common/http';
import { Injectable, type Signal } from '@angular/core';
import { CONSTANTS } from '../shared/constant';

/**
 * Clients vus par l'admin, en lecture seule : ils s'inscrivent et gèrent leur profil eux-mêmes.
 *
 * Les méthodes `*Resource` renvoient une ressource (chargement, erreur, valeur en signaux) :
 * elles s'appellent dans un contexte d'injection, par exemple à l'initialisation d'un champ de composant.
 */
@Injectable({
    providedIn: 'root',
})
export class CustomerService extends AdminEntityService<Customer> {
    protected readonly path = CONSTANTS.API_END_POINTS.CUSTOMERS;

    /**
     * Liste filtrée : `{ emailVerified: true }` ne garde que les e-mails vérifiés,
     * `{}` renvoie tous les clients. Recharge quand le filtre change.
     */
    customersResource(filter: Signal<CustomerListQueryDto>) {
        return httpResource<ApiResponseDto<Customer[]>>(() => {
            const { emailVerified } = filter();
            const params: Record<string, boolean> = emailVerified === undefined ? {} : { emailVerified };
            return { url: this.getAdminEntityEndpoint(), withCredentials: true, params };
        });
    }
}
