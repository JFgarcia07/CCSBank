export type EstadoAsistencia = 'ASISTIO' | 'AUSENCIA_JUSTIFICADA' | 'AUSENCIA_INJUSTIFICADA'

export interface AlumnoAsistencia {
  alumnoId: string
  /** "Apellidos, Nombre" */
  alumno: string
  estado: EstadoAsistencia | null
  porTarjeta: boolean
  tieneTarjeta: boolean
}

export interface ResumenAsistencia {
  asistio: number
  justificadas: number
  injustificadas: number
  sinMarcar: number
}

export interface AsistenciaDelDia {
  /** AAAA-MM-DD */
  fecha: string
  hoy: string
  alumnos: AlumnoAsistencia[]
  resumen: ResumenAsistencia
}

export interface ResultadoTarjetaAsistencia {
  alumnoId: string
  alumno: string
  estado: 'ASISTIO'
  yaMarcada: boolean
  antes: EstadoAsistencia | null
}
