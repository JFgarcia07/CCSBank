export interface Unidad {
  id: string
  anio: number
  numero: number
  /** "First Quarter 2027" */
  nombre: string
  /** AAAA-MM-DD */
  inicio: string
  fin: string
  cerrada: boolean
  estado: 'pasada' | 'actual' | 'futura'
}

export interface DatosUnidad {
  numero: number
  inicio: string
  fin: string
}

export interface ResumenCierre {
  alumnos: number
  totalSaldo: string
  cobrosPendientes: number
  totalPendiente: string
}
