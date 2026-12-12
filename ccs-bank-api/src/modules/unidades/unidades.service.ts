import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.js';
import { fechaTexto, hoyGuatemala, nombreUnidad, rangoDe } from '../../common/unidades.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { montoAPerder } from './cierre.js';
import { GuardarUnidadesDto } from './dto/guardar-unidades.dto.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class UnidadesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar() {
    const unidades = await this.prisma.unidad.findMany({ orderBy: [{ anio: 'asc' }, { numero: 'asc' }] });
    return unidades.map((u) => ({
      id: u.id,
      anio: u.anio,
      numero: u.numero,
      nombre: nombreUnidad(u),
      inicio: fechaTexto(u.inicio),
      fin: fechaTexto(u.fin),
      cerrada: !!u.cerradaEn,
      estado: rangoDe(u).estado,
    }));
  }

  async guardar(dto: GuardarUnidadesDto, usuario: UsuarioAutenticado) {
    const numeros = new Set(dto.unidades.map((u) => u.numero));
    if (numeros.size !== dto.unidades.length) throw new BadRequestException('Hay una unidad repetida.');

    await this.prisma.$transaction(async (tx) => {
      const actuales = await tx.unidad.findMany();
      // Cómo quedaría el calendario completo después de guardar.
      const final = new Map(
        actuales.map((u) => [
          `${u.anio}-${u.numero}`,
          { anio: u.anio, numero: u.numero, inicio: fechaTexto(u.inicio), fin: fechaTexto(u.fin) },
        ]),
      );
      for (const u of dto.unidades) {
        if (Number.isNaN(Date.parse(u.inicio)) || Number.isNaN(Date.parse(u.fin))) {
          throw new BadRequestException('Alguna fecha no es válida.');
        }
        if (u.inicio > u.fin) {
          throw new BadRequestException(`En ${nombreUnidad({ ...u, anio: dto.anio })} el inicio va después del fin.`);
        }
        const antes = actuales.find((a) => a.anio === dto.anio && a.numero === u.numero);
        if (antes?.cerradaEn && (fechaTexto(antes.inicio) !== u.inicio || fechaTexto(antes.fin) !== u.fin)) {
          throw new ConflictException(`${nombreUnidad(antes)} ya está cerrada: sus fechas no se pueden cambiar.`);
        }
        final.set(`${dto.anio}-${u.numero}`, { anio: dto.anio, ...u });
      }

      const ordenadas = [...final.values()].sort((a, b) => a.anio - b.anio || a.numero - b.numero);
      for (let i = 1; i < ordenadas.length; i++) {
        const [previa, actual] = [ordenadas[i - 1]!, ordenadas[i]!];
        if (actual.inicio <= previa.fin) {
          throw new BadRequestException(
            `${nombreUnidad(actual)} debe empezar después de que termine ${nombreUnidad(previa)}.`,
          );
        }
      }

      for (const u of dto.unidades) {
        const data = { inicio: new Date(u.inicio), fin: new Date(u.fin) };
        await tx.unidad.upsert({
          where: { anio_numero: { anio: dto.anio, numero: u.numero } },
          create: { anio: dto.anio, numero: u.numero, ...data },
          update: data,
        });
      }
      await tx.auditoria.create({
        data: {
          usuarioId: usuario.id,
          accion: 'GUARDAR_UNIDADES',
          entidad: 'Unidad',
          detalle: { anio: dto.anio, unidades: dto.unidades.map((u) => ({ ...u })) },
        },
      });
    });
    return this.listar();
  }

  /** Carga la unidad y comprueba que ya se pueda cerrar. */
  private async cerrable(id: string, tx: Tx) {
    const u = await tx.unidad.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('La unidad no existe.');
    if (u.cerradaEn) throw new ConflictException('Esta unidad ya está cerrada.');
    if (fechaTexto(u.fin) >= hoyGuatemala()) {
      throw new ConflictException('La unidad todavía no termina. Podrás cerrarla después de su fecha final.');
    }
    const anterior = await tx.unidad.findFirst({
      where: { cerradaEn: null, inicio: { lt: u.inicio } },
      orderBy: { inicio: 'asc' },
    });
    if (anterior) throw new ConflictException(`Primero cierra ${nombreUnidad(anterior)}.`);
    return u;
  }

  /** Lo que pasaría al cerrar: cuánto pierde cada cuenta y qué cobros se anulan. */
  private async calcular(hasta: Date, tx: Tx) {
    const cuentas = await tx.cuenta.findMany({
      where: { usuario: { rol: 'ALUMNO' } },
      select: { id: true, saldo: true },
    });
    const deAlumnos = { usuario: { rol: 'ALUMNO' as const } };
    const despues = await tx.transaccion.groupBy({
      by: ['cuentaId'],
      where: { fecha: { gt: hasta }, cuenta: deAlumnos },
      _sum: { monto: true },
    });
    const gastos = await tx.transaccion.groupBy({
      by: ['cuentaId'],
      where: { fecha: { gt: hasta }, tipo: { in: ['COMPRA', 'TRANSFERENCIA'] }, monto: { lt: 0 }, cuenta: deAlumnos },
      _sum: { monto: true },
    });
    const movido = new Map(despues.map((d) => [d.cuentaId, d._sum.monto]));
    const gastado = new Map(gastos.map((g) => [g.cuentaId, g._sum.monto]));
    const perdidas = cuentas
      .map((c) => ({ cuentaId: c.id, monto: montoAPerder(c.saldo, movido.get(c.id), gastado.get(c.id)) }))
      .filter((p) => !p.monto.isZero());

    const pendientes = await tx.cobroPendiente.aggregate({
      where: { estado: 'PENDIENTE', creadoEn: { lte: hasta }, cuenta: deAlumnos },
      _sum: { monto: true },
      _count: true,
    });

    return {
      perdidas,
      resumen: {
        alumnos: perdidas.length,
        totalSaldo: perdidas.reduce((s, p) => s.plus(p.monto), new Prisma.Decimal(0)).toFixed(2),
        cobrosPendientes: pendientes._count,
        totalPendiente: (pendientes._sum.monto ?? new Prisma.Decimal(0)).toFixed(2),
      },
    };
  }

  async vistaPrevia(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const u = await this.cerrable(id, tx);
      return (await this.calcular(rangoDe(u).hasta, tx)).resumen;
    });
  }

  /**
   * Cierra la unidad: el saldo sobrante de cada alumno pasa a cero con un movimiento CIERRE
   * (el saldo nunca se edita sin transacción) y los cobros sin cobrar se anulan. No se puede deshacer.
   */
  async cerrar(id: string, usuario: UsuarioAutenticado) {
    return this.prisma.$transaction(
      async (tx) => {
        const u = await this.cerrable(id, tx);
        const { hasta, nombre } = rangoDe(u);
        const { perdidas, resumen } = await this.calcular(hasta, tx);

        const { count } = await tx.unidad.updateMany({
          where: { id, cerradaEn: null },
          data: { cerradaEn: new Date(), cerradaPorId: usuario.id },
        });
        if (!count) throw new ConflictException('Esta unidad ya está cerrada.');

        await tx.transaccion.createMany({
          data: perdidas.map((p) => ({
            cuentaId: p.cuentaId,
            tipo: 'CIERRE' as const,
            monto: p.monto.negated(),
            concepto: `Cierre de ${nombre}`,
            creadoPorId: usuario.id,
            fecha: hasta, // pertenece a la unidad que se cierra, aunque se cierre días después
          })),
        });
        for (const p of perdidas) {
          await tx.cuenta.update({ where: { id: p.cuentaId }, data: { saldo: { decrement: p.monto } } });
        }
        await tx.cobroPendiente.updateMany({
          where: { estado: 'PENDIENTE', creadoEn: { lte: hasta }, cuenta: { usuario: { rol: 'ALUMNO' } } },
          data: { estado: 'ANULADO' },
        });
        await tx.auditoria.create({
          data: { usuarioId: usuario.id, accion: 'CERRAR_UNIDAD', entidad: 'Unidad', entidadId: id, detalle: resumen },
        });
        return resumen;
      },
      { timeout: 60_000, isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}
