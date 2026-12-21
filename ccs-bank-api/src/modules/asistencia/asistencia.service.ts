import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.js';
import { hoyGuatemala } from '../../common/unidades.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { resumirAsistencia, type EstadoAsistenciaTexto } from './estados.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

@Injectable()
export class AsistenciaService {
  constructor(private readonly prisma: PrismaService) {}

  /** ADMIN entra a cualquier clase; el MAESTRO solo a las que tiene asignadas. */
  private async verificarAcceso(usuario: UsuarioAutenticado, gradoId: string) {
    if (usuario.rol === 'ADMIN') {
      const grado = await this.prisma.grado.findUnique({ where: { id: gradoId }, select: { id: true } });
      if (!grado) throw new NotFoundException('La clase no existe.');
      return;
    }
    const asignado = await this.prisma.maestroGrado.findUnique({
      where: { maestroId_gradoId: { maestroId: usuario.id, gradoId } },
      select: { gradoId: true },
    });
    if (!asignado) throw new ForbiddenException('No tienes acceso a esta clase.');
  }

  /** Valida el día (AAAA-MM-DD, real y no futuro). Sin día, hoy. */
  private validarDia(texto: string | undefined) {
    const hoy = hoyGuatemala();
    const fecha = texto ?? hoy;
    if (!FECHA.test(fecha) || Number.isNaN(Date.parse(fecha)) || new Date(fecha).toISOString().slice(0, 10) !== fecha) {
      throw new BadRequestException('La fecha no es válida.');
    }
    if (fecha > hoy) throw new BadRequestException('No se puede tomar asistencia de un día que aún no llega.');
    return { texto: fecha, hoy, valor: new Date(fecha) };
  }

  /** Los alumnos de la clase con su marca del día. */
  async dia(gradoId: string, usuario: UsuarioAutenticado, fechaTexto?: string) {
    await this.verificarAcceso(usuario, gradoId);
    const { texto, hoy, valor } = this.validarDia(fechaTexto);
    const alumnos = await this.prisma.usuario.findMany({
      where: { gradoId, rol: 'ALUMNO', activo: true },
      select: {
        id: true,
        nombre: true,
        apellidos: true,
        tarjeta: { select: { uidNfc: true } },
        asistencias: { where: { fecha: valor }, select: { estado: true, porTarjeta: true } },
      },
      orderBy: [{ apellidos: 'asc' }, { nombre: 'asc' }],
    });
    const filas = alumnos.map((a) => ({
      alumnoId: a.id,
      alumno: `${a.apellidos}, ${a.nombre}`,
      estado: (a.asistencias[0]?.estado ?? null) as EstadoAsistenciaTexto | null,
      porTarjeta: a.asistencias[0]?.porTarjeta ?? false,
      tieneTarjeta: !!a.tarjeta?.uidNfc,
    }));
    return { fecha: texto, hoy, alumnos: filas, resumen: resumirAsistencia(filas.map((f) => f.estado)) };
  }

  /** Marca (o quita la marca) a mano. */
  async marcar(
    gradoId: string,
    alumnoId: string,
    fechaTexto: string,
    estado: EstadoAsistenciaTexto | null,
    usuario: UsuarioAutenticado,
  ) {
    await this.verificarAcceso(usuario, gradoId);
    const { valor } = this.validarDia(fechaTexto);
    const alumno = await this.prisma.usuario.findUnique({
      where: { id: alumnoId },
      select: { rol: true, gradoId: true, activo: true },
    });
    if (!alumno || alumno.rol !== 'ALUMNO' || alumno.gradoId !== gradoId || !alumno.activo) {
      throw new NotFoundException('El alumno no está en esta clase.');
    }
    if (estado === null) {
      await this.prisma.asistencia.deleteMany({ where: { alumnoId, fecha: valor } });
      return { alumnoId, estado: null };
    }
    await this.prisma.asistencia.upsert({
      where: { alumnoId_fecha: { alumnoId, fecha: valor } },
      create: { alumnoId, gradoId, fecha: valor, estado, porTarjeta: false, registradoPorId: usuario.id },
      update: { estado, porTarjeta: false, registradoPorId: usuario.id },
    });
    return { alumnoId, estado };
  }

  /** Con la tarjeta: el alumno queda como "asistió" hoy. */
  async marcarConTarjeta(gradoId: string, uidCrudo: string, usuario: UsuarioAutenticado) {
    await this.verificarAcceso(usuario, gradoId);
    const { valor } = this.validarDia(undefined);
    const tarjeta = await this.prisma.tarjeta.findUnique({
      where: { uidNfc: uidCrudo.replace(/[\s:]/g, '').toUpperCase() },
      select: { estado: true, usuario: { select: { id: true, nombre: true, apellidos: true, gradoId: true, activo: true } } },
    });
    const a = tarjeta?.usuario;
    if (!tarjeta || !a || a.gradoId !== gradoId || !a.activo) {
      throw new NotFoundException('Esta tarjeta no está registrada en esta clase.');
    }
    if (tarjeta.estado !== 'ACTIVA') {
      throw new ForbiddenException('Esta tarjeta está bloqueada. Marca la asistencia a mano.');
    }
    const antes = await this.prisma.asistencia.findUnique({
      where: { alumnoId_fecha: { alumnoId: a.id, fecha: valor } },
      select: { estado: true },
    });
    if (antes?.estado !== 'ASISTIO') {
      await this.prisma.asistencia.upsert({
        where: { alumnoId_fecha: { alumnoId: a.id, fecha: valor } },
        create: { alumnoId: a.id, gradoId, fecha: valor, estado: 'ASISTIO', porTarjeta: true, registradoPorId: usuario.id },
        update: { estado: 'ASISTIO', porTarjeta: true, registradoPorId: usuario.id },
      });
    }
    return {
      alumnoId: a.id,
      alumno: `${a.nombre} ${a.apellidos}`,
      estado: 'ASISTIO' as const,
      yaMarcada: antes?.estado === 'ASISTIO',
      antes: (antes?.estado ?? null) as EstadoAsistenciaTexto | null,
    };
  }
}
