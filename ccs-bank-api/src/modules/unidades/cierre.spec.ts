import { describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { fechaDeCobro, rangoDe, rangosDe } from '../../common/unidades.js';
import { montoAPerder } from './cierre.js';

const d = (n: number) => new Prisma.Decimal(n);
const perder = (saldo: number, movidoDespues = 0, gastadoDespues = 0) =>
  montoAPerder(d(saldo), d(movidoDespues), d(gastadoDespues)).toNumber();

describe('cierre de unidad', () => {
  it('pierde todo lo que sobraba', () => {
    expect(perder(80)).toBe(80);
  });

  it('las deudas pasan a la siguiente unidad', () => {
    expect(perder(-15)).toBe(0);
  });

  it('no toca el dinero ganado después de la unidad', () => {
    // Terminó con 100 y ya ganó 50 en la unidad nueva.
    expect(perder(150, 50)).toBe(100);
  });

  it('no descuenta dos veces lo que ya se gastó antes de cerrar', () => {
    // Terminó con 100 y compró 30 antes de que el admin cerrara.
    expect(perder(70, -30, -30)).toBe(70);
  });

  it('un fine nuevo no se paga con el dinero de la unidad anterior', () => {
    // Terminó con 100 y le pusieron un fine de 20 en la unidad nueva: pierde 100 y queda debiendo 20.
    expect(perder(80, -20)).toBe(100);
  });
});

describe('fecha de un cobro', () => {
  const unidad = (cerradaEn: Date | null) =>
    rangoDe({ id: 'u', anio: 2020, numero: 1, inicio: new Date('2020-01-10'), fin: new Date('2020-03-20'), cerradaEn });
  const emitido = new Date('2020-03-19T15:00:00Z');
  const ahora = new Date('2020-03-25T15:00:00Z');

  it('cobrado tarde, cuenta en la unidad en que se emitió', () => {
    const u = unidad(null);
    expect(fechaDeCobro(emitido, [u], ahora)).toEqual(u.hasta);
  });

  it('cobrado durante la unidad, lleva la fecha real', () => {
    const durante = new Date('2020-03-19T18:00:00Z');
    expect(fechaDeCobro(emitido, [unidad(null)], durante)).toEqual(durante);
  });

  it('un pago emitido fuera de la unidad lleva la fecha real', () => {
    expect(fechaDeCobro(new Date('2020-03-22T15:00:00Z'), [unidad(null)], ahora)).toEqual(ahora);
  });
});

describe('días sin unidad', () => {
  const guardada = (numero: number, inicio: string, fin: string) => ({
    id: `u${numero}`,
    anio: 2020,
    numero,
    inicio: new Date(inicio),
    fin: new Date(fin),
    cerradaEn: null,
  });

  it('cuentan en la unidad siguiente', () => {
    const [q1, q2] = rangosDe([guardada(2, '2020-04-06', '2020-06-19'), guardada(1, '2020-01-10', '2020-03-20')]);
    const vacaciones = new Date('2020-03-25T15:00:00Z');
    expect(vacaciones >= q2!.desde && vacaciones <= q2!.hasta).toBe(true);
    expect(vacaciones <= q1!.hasta).toBe(false);
    // Antes de la primera unidad también cuenta en ella.
    expect(new Date('2019-12-01T12:00:00Z') >= q1!.desde).toBe(true);
    // El calendario no cambia.
    expect(q2!.inicio.toISOString()).toBe('2020-04-06T06:00:00.000Z');
  });
});
