import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator.js';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.js';
import { ConsultarTarjetaDto } from '../tienda/dto/tarjeta.dto.js';
import { AsistenciaService } from './asistencia.service.js';
import { MarcarAsistenciaDto } from './dto/asistencia.dto.js';

// El MAESTRO solo opera en sus clases; el ADMIN, en todas.
@ApiTags('asistencia')
@ApiBearerAuth()
@Roles('MAESTRO')
@Controller('asistencia')
export class AsistenciaController {
  constructor(private readonly asistencia: AsistenciaService) {}

  @Get('clases/:id')
  @ApiOperation({ summary: 'Asistencia de la clase en un día (por defecto, hoy)' })
  @ApiQuery({ name: 'fecha', required: false, example: '2027-03-10' })
  dia(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('fecha') fecha: string | undefined,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ) {
    return this.asistencia.dia(id, usuario, fecha);
  }

  @Put('clases/:id/alumnos/:alumnoId')
  @ApiOperation({ summary: 'Marcar la asistencia de un alumno a mano (estado null = quitar la marca)' })
  marcar(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('alumnoId', ParseUUIDPipe) alumnoId: string,
    @Body() dto: MarcarAsistenciaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ) {
    return this.asistencia.marcar(id, alumnoId, dto.fecha, dto.estado, usuario);
  }

  @Post('clases/:id/tarjeta')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marcar "asistió" hoy al alumno dueño de la tarjeta NFC' })
  conTarjeta(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConsultarTarjetaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ) {
    return this.asistencia.marcarConTarjeta(id, dto.uid, usuario);
  }
}
