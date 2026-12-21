import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches, ValidateIf } from 'class-validator';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MENSAJE = 'La fecha debe tener el formato AAAA-MM-DD.';

export class AperturaTiendaDto {
  @ApiPropertyOptional({ description: 'Primer día en que se puede comprar (AAAA-MM-DD). Vacío = sin límite.', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Matches(FECHA, { message: MENSAJE })
  abreEn?: string | null;

  @ApiPropertyOptional({ description: 'Último día en que se puede comprar (AAAA-MM-DD). Vacío = sin límite.', nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Matches(FECHA, { message: MENSAJE })
  cierraEn?: string | null;
}
