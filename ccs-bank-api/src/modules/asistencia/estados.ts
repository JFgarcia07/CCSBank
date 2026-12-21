export const ESTADOS_ASISTENCIA = ['ASISTIO', 'AUSENCIA_JUSTIFICADA', 'AUSENCIA_INJUSTIFICADA'] as const;
export type EstadoAsistenciaTexto = (typeof ESTADOS_ASISTENCIA)[number];

/** Cuenta cuántos alumnos hay en cada estado; los que no tienen marca van aparte. */
export function resumirAsistencia(estados: (EstadoAsistenciaTexto | null)[]) {
  return {
    asistio: estados.filter((e) => e === 'ASISTIO').length,
    justificadas: estados.filter((e) => e === 'AUSENCIA_JUSTIFICADA').length,
    injustificadas: estados.filter((e) => e === 'AUSENCIA_INJUSTIFICADA').length,
    sinMarcar: estados.filter((e) => e === null).length,
  };
}
