import { Prisma } from '../../generated/prisma/client.js';

export interface Movimiento {
  tipo: string;
  monto: Prisma.Decimal;
  fecha: Date;
}

const cero = () => new Prisma.Decimal(0);

/** Lunes (AAAA-MM-DD) de la semana en la que cae un instante, con la hora de Guatemala (UTC-6). */
export function lunesGuatemala(fecha: Date): string {
  const d = new Date(fecha.getTime() - 6 * 3600 * 1000);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/**
 * Totales y movimiento semanal. El cierre de unidad no cuenta como gasto: no es algo que el alumno haga.
 * Las semanas sin movimientos entre `desde` y `hasta` salen en cero.
 */
export function resumirMovimientos(movimientos: Movimiento[], desde: Date, hasta: Date) {
  const totales = { salarios: cero(), bonus: cero(), fines: cero(), compras: cero() };
  const semanas = new Map<string, { ingresos: Prisma.Decimal; gastos: Prisma.Decimal }>();

  const ultima = lunesGuatemala(hasta);
  for (let lunes = lunesGuatemala(desde); lunes <= ultima; ) {
    semanas.set(lunes, { ingresos: cero(), gastos: cero() });
    const d = new Date(`${lunes}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7);
    lunes = d.toISOString().slice(0, 10);
  }

  for (const m of movimientos) {
    if (m.tipo === 'CIERRE') continue;
    if (m.tipo === 'SALARIO') totales.salarios = totales.salarios.plus(m.monto);
    else if (m.tipo === 'BONUS') totales.bonus = totales.bonus.plus(m.monto);
    else if (m.tipo === 'FINE') totales.fines = totales.fines.plus(m.monto.abs());
    else if ((m.tipo === 'COMPRA' || m.tipo === 'TRANSFERENCIA') && m.monto.isNegative()) {
      totales.compras = totales.compras.plus(m.monto.abs());
    }
    const semana = semanas.get(lunesGuatemala(m.fecha));
    if (!semana) continue;
    if (m.monto.isNegative()) semana.gastos = semana.gastos.plus(m.monto.abs());
    else semana.ingresos = semana.ingresos.plus(m.monto);
  }

  return {
    totales,
    semanas: [...semanas].map(([semana, v]) => ({ semana, ...v })),
  };
}
