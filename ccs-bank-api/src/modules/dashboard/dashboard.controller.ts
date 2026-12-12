import { Controller, Get, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator.js';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Roles('MAESTRO')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Resumen de las cuentas de los alumnos, por unidad' })
  resumen(
    @Query('unidadId', new ParseUUIDPipe({ optional: true })) unidadId: string | undefined,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ) {
    return this.dashboard.resumen(usuario, unidadId);
  }
}
