import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, Matches, Max, Min, ValidateNested } from 'class-validator';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export class UnidadDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  @Max(4)
  numero: number;

  @ApiProperty({ example: '2027-01-11' })
  @Matches(FECHA, { message: 'La fecha de inicio debe tener formato AAAA-MM-DD.' })
  inicio: string;

  @ApiProperty({ example: '2027-03-19' })
  @Matches(FECHA, { message: 'La fecha de fin debe tener formato AAAA-MM-DD.' })
  fin: string;
}

export class GuardarUnidadesDto {
  @ApiProperty({ example: 2027 })
  @IsInt()
  @Min(2016, { message: 'El año no es válido.' })
  @Max(2100, { message: 'El año no es válido.' })
  anio: number;

  @ApiProperty({ type: [UnidadDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Pon las fechas de al menos una unidad.' })
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => UnidadDto)
  unidades: UnidadDto[];
}
