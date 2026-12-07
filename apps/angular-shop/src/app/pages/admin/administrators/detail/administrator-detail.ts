import { AdminAdministratorService } from '../../../../services/entities/admin/admin-administrator.service';
import type { AdministratorRequestDto, AdministratorResponseDto as Administrator } from '@fpm/contracts';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EntityDetail } from '../../../../shared/CRUD/entity-detail';
import { ADMINISTRATOR_SPECS } from '../constants';
import { RouterLink } from '@angular/router';

/** /admin/administrateurs/:id : fiche d'un administrateur, avec modification et suppression. */
@Component({
  selector: 'app-administrator-detail',
  imports: [RouterLink],
  templateUrl: './administrator-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdministratorDetail extends EntityDetail<Administrator, AdministratorRequestDto> {
  protected readonly entityService = inject(AdminAdministratorService);
  protected readonly entitySpecs = ADMINISTRATOR_SPECS;
  protected readonly entityResource = this.entityService.entityResourceById(this.id);
}
