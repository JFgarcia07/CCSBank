import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator.js';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.js';
import { GuardarUnidadesDto } from './dto/guardar-unidades.dto.js';
import { UnidadesService } from './unidades.service.js';

@ApiTags('unidades')
@ApiBearerAuth()
@Controller('unidades')
export class UnidadesController {
  constructor(private readonly unidades: UnidadesService) {}

  @Get()
  @ApiOperation({ summary: 'Unidades (quarters) con sus fechas' })
  listar() {
    return this.unidades.listar();
  }

  @Put()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Guardar las fechas de las unidades de un año' })
  guardar(@Body() dto: GuardarUnidadesDto, @UsuarioActual() usuario: UsuarioAutenticado) {
    return this.unidades.guardar(dto, usuario);
  }

  @Get(':id/cierre')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Qué se perdería al cerrar la unidad' })
  vistaPrevia(@Param('id', ParseUUIDPipe) id: string) {
    return this.unidades.vistaPrevia(id);
  }

  @Post(':id/cierre')
  @Roles('ADMIN')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cerrar la unidad (no se puede deshacer)' })
  cerrar(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioAutenticado) {
    return this.unidades.cerrar(id, usuario);
  }
}
