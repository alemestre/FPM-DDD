import { CreateAdministratorUseCase } from '../../application/use-cases/create-administrator.use-case';
import { DeleteAdministratorUseCase } from '../../application/use-cases/delete-administrator.use-case';
import { UpdateAdministratorUseCase } from '../../application/use-cases/update-administrator.use-case';
import { ListAdministratorsUseCase } from '../../application/use-cases/list-administrators.use-case';
import { GetAdministratorUseCase } from '../../application/use-cases/get-administrator.use-case';
import { AuthenticatedUserId } from '../../../auth/interface/http/authenticated-user-id.decorator';
import { OnlyAdmin } from '../../../auth/interface/http/only-admin.decorator';
import { ListAdministratorsQueryDto } from './dto/list-administrators.query.dto';
import { CreateAdministratorDto } from './dto/create-administrator.dto';
import { UpdateAdministratorDto } from './dto/update-administrator.dto';
import { toAdministratorResponse } from './administrator.response.mapper';
import type { AdministratorResponseDto } from '@fpm/contracts';
import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query
} from '@nestjs/common';

/**
 * Administrators, managed by the admins. A new administrator receives an email to choose their password.
 * An administrator cannot delete or deactivate their own account (409).
 */
@Controller('admin/administrators')
@OnlyAdmin()
export class AdminAdministratorController {
    constructor(
        private readonly listAdministrators: ListAdministratorsUseCase,
        private readonly getAdministrator: GetAdministratorUseCase,
        private readonly createAdministrator: CreateAdministratorUseCase,
        private readonly updateAdministrator: UpdateAdministratorUseCase,
        private readonly deleteAdministrator: DeleteAdministratorUseCase
    ) {}

    @Get()
    async findAll(@Query() query: ListAdministratorsQueryDto): Promise<AdministratorResponseDto[]> {
        const administrators = await this.listAdministrators.execute(query);
        return administrators.map(toAdministratorResponse);
    }

    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<AdministratorResponseDto> {
        return toAdministratorResponse(await this.getAdministrator.execute(id));
    }

    @Post()
    async create(@Body() body: CreateAdministratorDto): Promise<AdministratorResponseDto> {
        return toAdministratorResponse(await this.createAdministrator.execute(body));
    }

    @Patch(':id')
    async update(
        @AuthenticatedUserId() actorId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: UpdateAdministratorDto
    ): Promise<AdministratorResponseDto> {
        return toAdministratorResponse(await this.updateAdministrator.execute(actorId, id, body));
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(
        @AuthenticatedUserId() actorId: string,
        @Param('id', ParseUUIDPipe) id: string
    ): Promise<void> {
        await this.deleteAdministrator.execute(actorId, id);
    }
}
