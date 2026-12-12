import { Prisma } from '../../generated/prisma/client.js';

const cero = new Prisma.Decimal(0);

/**
 * Cuánto dinero pierde una cuenta al cerrar la unidad:
 * lo que tenía al terminar la unidad, menos lo que ya gastó en compras después de esa fecha.
 * Las deudas (saldo negativo) no se tocan: pasan a la siguiente unidad.
 * El dinero ganado después de la unidad tampoco se toca.
 */
export function montoAPerder(
  saldoActual: Prisma.Decimal,
  movidoDespues: Prisma.Decimal | null | undefined,
  gastadoDespues: Prisma.Decimal | null | undefined, // compras posteriores (negativo)
): Prisma.Decimal {
  const saldoAlFin = saldoActual.minus(movidoDespues ?? cero);
  const restante = saldoAlFin.plus(gastadoDespues ?? cero);
  return restante.greaterThan(0) ? restante : cero;
}
