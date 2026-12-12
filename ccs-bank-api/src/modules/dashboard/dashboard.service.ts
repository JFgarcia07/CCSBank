import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.js';
import { buscarRango } from '../../common/unidades.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { resumirMovimientos } from './calculo.js';

const dinero = (v: Prisma.Decimal | null | undefined) => (v ?? new Prisma.Decimal(0)).toFixed(2);
const suma = (lista: Prisma.Decimal[]) => lista.reduce((s, v) => s.plus(v), new Prisma.Decimal(0));
const SEMANAS_SIN_UNIDAD = 12;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /** Resumen de las cuentas de las clases que puede ver el usuario (el admin, todas). */
  async resumen(usuario: UsuarioAutenticado, unidadId?: string) {
    const rango = await buscarRango(this.prisma, unidadId);
    const clases = await this.prisma.grado.findMany({
      // Los maestros asignados salen de MaestroGrado: la pertenencia se valida aquí, no en el navegador.
      where: usuario.rol === 'ADMIN' ? {} : { maestros: { some: { maestroId: usuario.id } } },
      select: { id: true, nombre: true },
      orderBy: { nombre: 'asc' },
    });
    const gradoIds = clases.map((c) => c.id);
    const deAlumnos = { rol: 'ALUMNO' as const, activo: true, gradoId: { in: gradoIds } };
    const enUnidad = rango ? { gte: rango.desde, lte: rango.hasta } : undefined;

    const ahora = new Date();
    const sinComenzar = !!rango && rango.desde > ahora; // ni siquiera ha empezado a recibir movimientos
    const base = rango
      ? new Date(Math.min(rango.inicio.getTime(), ahora.getTime()))
      : new Date(ahora.getTime() - (SEMANAS_SIN_UNIDAD - 1) * 7 * 24 * 3600 * 1000);
    const hasta = rango && rango.hasta < ahora ? rango.hasta : ahora;

    const [alumnos, movimientos, pendientes, alCierre, reportes, porPagar, entregas, tarjetas] = await Promise.all([
      this.prisma.usuario.findMany({
        where: deAlumnos,
        select: { id: true, nombre: true, apellidos: true, gradoId: true, cuenta: { select: { id: true, saldo: true } } },
      }),
      this.prisma.transaccion.findMany({
        where: { fecha: enUnidad ?? { gte: base }, cuenta: { usuario: deAlumnos } },
        select: { cuentaId: true, tipo: true, monto: true, fecha: true },
      }),
      this.prisma.cobroPendiente.aggregate({
        where: { estado: 'PENDIENTE', creadoEn: enUnidad, cuenta: { usuario: deAlumnos } },
        _sum: { monto: true },
        _count: true,
      }),
      // En una unidad pasada el saldo es el que había al terminarla (antes de su cierre).
      rango?.estado === 'pasada'
        ? this.prisma.transaccion.groupBy({
            by: ['cuentaId'],
            where: {
              cuenta: { usuario: deAlumnos },
              fecha: { lte: rango.hasta },
              NOT: { tipo: 'CIERRE', fecha: rango.hasta },
            },
            _sum: { monto: true },
          })
        : Promise.resolve(null),
      this.prisma.reporteSemanal.groupBy({
        by: ['alumnoId'],
        where: { estado: 'PENDIENTE', alumno: deAlumnos },
        _count: true,
      }),
      this.prisma.reporteSemanal.count({ where: { estado: 'APROBADO', pagadoEn: null, alumno: deAlumnos } }),
      this.prisma.compra.count({ where: { entregadaEn: null, alumno: deAlumnos } }),
      this.prisma.tarjeta.count({ where: { estado: 'SOLICITADA', usuario: deAlumnos } }),
    ]);

    const saldosPasados = alCierre && new Map(alCierre.map((f) => [f.cuentaId, f._sum.monto]));
    const nombreClase = new Map(clases.map((c) => [c.id, c.nombre]));
    const revisar = new Map(reportes.map((r) => [r.alumnoId, r._count]));
    const filas = alumnos.map((a) => {
      const saldo =
        sinComenzar
          ? null
          : saldosPasados
            ? a.cuenta && saldosPasados.get(a.cuenta.id)
            : a.cuenta?.saldo;
      return { ...a, saldo: saldo ?? new Prisma.Decimal(0) };
    });

    // La gráfica arranca antes si hay movimientos de los días previos a la unidad.
    const desde = movimientos.reduce((d, m) => (m.fecha < d ? m.fecha : d), base);
    const { totales, semanas } = resumirMovimientos(movimientos, desde, hasta > desde ? hasta : desde);
    const porCuenta = new Map(alumnos.flatMap((a) => (a.cuenta ? [[a.cuenta.id, a.gradoId] as const] : [])));
    const totalDe = (gradoId: string, tipo: 'BONUS' | 'FINE') =>
      suma(
        movimientos.filter((m) => m.tipo === tipo && porCuenta.get(m.cuentaId) === gradoId).map((m) => m.monto.abs()),
      );

    const alumnoResumen = (a: (typeof filas)[number]) => ({
      id: a.id,
      nombre: a.nombre,
      apellidos: a.apellidos,
      clase: nombreClase.get(a.gradoId ?? '') ?? '',
      saldo: dinero(a.saldo),
    });
    const porSaldo = [...filas].sort((a, b) => b.saldo.comparedTo(a.saldo));

    return {
      totales: {
        alumnos: alumnos.length,
        saldo: dinero(suma(filas.map((a) => a.saldo))),
        salarios: dinero(totales.salarios),
        bonus: dinero(totales.bonus),
        fines: dinero(totales.fines),
        compras: dinero(totales.compras),
        porCobrar: dinero(pendientes._sum.monto),
        pagosPorCobrar: pendientes._count,
      },
      semanas: (sinComenzar ? [] : semanas).map((s) => ({
        semana: s.semana,
        ingresos: dinero(s.ingresos),
        gastos: dinero(s.gastos),
      })),
      clases: clases.map((c) => {
        const deClase = filas.filter((a) => a.gradoId === c.id);
        return {
          id: c.id,
          nombre: c.nombre,
          alumnos: deClase.length,
          saldo: dinero(suma(deClase.map((a) => a.saldo))),
          bonus: dinero(totalDe(c.id, 'BONUS')),
          fines: dinero(totalDe(c.id, 'FINE')),
          reportesPorRevisar: deClase.reduce((n, a) => n + (revisar.get(a.id) ?? 0), 0),
        };
      }),
      mayores: porSaldo.filter((a) => a.saldo.greaterThan(0)).slice(0, 5).map(alumnoResumen),
      deudores: porSaldo.filter((a) => a.saldo.isNegative() && !a.saldo.isZero()).reverse().map(alumnoResumen),
      // Lo pendiente de atender es de hoy, no de la unidad que se esté viendo.
      atencion: {
        reportesPorRevisar: reportes.reduce((n, r) => n + r._count, 0),
        salariosPorPagar: porPagar,
        entregasPendientes: entregas,
        tarjetasSolicitadas: tarjetas,
      },
    };
  }
}
