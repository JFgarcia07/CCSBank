import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, Matches, ValidateIf } from 'class-validator';
import { ESTADOS_ASISTENCIA, type EstadoAsistenciaTexto } from '../estados.js';

export class MarcarAsistenciaDto {
  @ApiProperty({ example: '2027-03-10', description: 'Día de la asistencia (AAAA-MM-DD)' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato AAAA-MM-DD.' })
  fecha: string;

  @ApiPropertyOptional({ enum: ESTADOS_ASISTENCIA, nullable: true, description: 'null quita la marca' })
  @ValidateIf((_, v) => v !== null)
  @IsIn(ESTADOS_ASISTENCIA, { message: 'Elige: asistió, ausencia justificada o ausencia injustificada.' })
  estado: EstadoAsistenciaTexto | null;
}
