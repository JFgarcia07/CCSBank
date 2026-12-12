import { describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { lunesGuatemala, resumirMovimientos } from './calculo.js';

const mov = (tipo: string, monto: number, fecha: string) => ({
  tipo,
  monto: new Prisma.Decimal(monto),
  fecha: new Date(fecha),
});

describe('dashboard', () => {
  it('la semana se calcula con la hora de Guatemala', () => {
    // Lunes 03:00 UTC todavía es domingo en Guatemala.
    expect(lunesGuatemala(new Date('2026-03-09T03:00:00Z'))).toBe('2026-03-02');
    expect(lunesGuatemala(new Date('2026-03-09T12:00:00Z'))).toBe('2026-03-09');
  });

  it('suma por tipo, ignora el cierre y rellena semanas vacías', () => {
    const r = resumirMovimientos(
      [
        mov('SALARIO', 100, '2026-03-03T15:00:00Z'),
        mov('BONUS', 20, '2026-03-03T15:00:00Z'),
        mov('FINE', -15, '2026-03-04T15:00:00Z'),
        mov('COMPRA', -40, '2026-03-17T15:00:00Z'),
        mov('CIERRE', -65, '2026-03-18T15:00:00Z'),
      ],
      new Date('2026-03-02T12:00:00Z'),
      new Date('2026-03-18T12:00:00Z'),
    );
    expect(Object.values(r.totales).map(Number)).toEqual([100, 20, 15, 40]);
    expect(r.semanas.map((s) => [s.semana, s.ingresos.toNumber(), s.gastos.toNumber()])).toEqual([
      ['2026-03-02', 120, 15],
      ['2026-03-09', 0, 0],
      ['2026-03-16', 0, 40],
    ]);
  });
});
