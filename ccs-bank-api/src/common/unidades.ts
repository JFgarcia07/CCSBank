import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

// Las unidades (quarters) son de todo el colegio. Las fechas se entienden con la hora de Guatemala (UTC-6).

export const NOMBRES_UNIDAD = ['First Quarter', 'Second Quarter', 'Third Quarter', 'Fourth Quarter'];

export const nombreUnidad = (u: { numero: number; anio: number }) =>
  `${NOMBRES_UNIDAD[u.numero - 1] ?? `Quarter ${u.numero}`} ${u.anio}`;

/** Fecha de una columna @db.Date como AAAA-MM-DD. */
export const fechaTexto = (d: Date) => d.toISOString().slice(0, 10);

/** Hoy en Guatemala como AAAA-MM-DD. */
export const hoyGuatemala = () => fechaTexto(new Date(Date.now() - 6 * 3600 * 1000));

export interface RangoUnidad {
  id: string;
  nombre: string;
  desde: Date;
  hasta: Date;
  cerrada: boolean;
  estado: 'pasada' | 'actual' | 'futura';
}

export function rangoDe(u: {
  id: string;
  anio: number;
  numero: number;
  inicio: Date;
  fin: Date;
  cerradaEn: Date | null;
}): RangoUnidad {
  const inicio = fechaTexto(u.inicio);
  const fin = fechaTexto(u.fin);
  const hoy = hoyGuatemala();
  return {
    id: u.id,
    nombre: nombreUnidad(u),
    desde: new Date(`${inicio}T00:00:00.000-06:00`),
    hasta: new Date(`${fin}T23:59:59.999-06:00`),
    cerrada: !!u.cerradaEn,
    estado: u.cerradaEn || fin < hoy ? 'pasada' : inicio > hoy ? 'futura' : 'actual',
  };
}

/**
 * Fecha con la que se registra un cobro. Si el pago es de una unidad que ya terminó pero aún no se cierra,
 * cuenta en esa unidad (así el cierre también se lo lleva si no se gastó).
 */
export function fechaDeCobro(creadoEn: Date, rangos: RangoUnidad[], ahora = new Date()): Date {
  const u = rangos.find((r) => !r.cerrada && r.hasta < ahora && creadoEn >= r.desde && creadoEn <= r.hasta);
  return u ? u.hasta : ahora;
}

/** Rango de la unidad pedida, o null si no se pidió ninguna (= todo el historial). */
export async function buscarRango(prisma: PrismaService, unidadId: string | undefined): Promise<RangoUnidad | null> {
  if (!unidadId) return null;
  const u = await prisma.unidad.findUnique({ where: { id: unidadId } });
  if (!u) throw new NotFoundException('La unidad no existe.');
  return rangoDe(u);
}

/** Impide cambiar dinero de una unidad ya cerrada (descuadraría el cierre). */
export async function exigirUnidadAbierta(prisma: PrismaService | Prisma.TransactionClient, fecha: Date) {
  const cerradas = await prisma.unidad.findMany({ where: { cerradaEn: { not: null } } });
  const dentro = cerradas.map(rangoDe).find((r) => fecha >= r.desde && fecha <= r.hasta);
  if (dentro) {
    throw new ConflictException(`Ese movimiento es de ${dentro.nombre}, que ya está cerrada y no se puede cambiar.`);
  }
}
