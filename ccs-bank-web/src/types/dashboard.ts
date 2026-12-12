export interface SemanaResumen {
  /** Lunes, AAAA-MM-DD */
  semana: string
  ingresos: string
  gastos: string
}

export interface ClaseResumen {
  id: string
  nombre: string
  alumnos: number
  saldo: string
  bonus: string
  fines: string
  reportesPorRevisar: number
}

export interface AlumnoSaldo {
  id: string
  nombre: string
  apellidos: string
  clase: string
  saldo: string
}

export interface ResumenDashboard {
  totales: {
    alumnos: number
    saldo: string
    salarios: string
    bonus: string
    fines: string
    compras: string
    porCobrar: string
    pagosPorCobrar: number
  }
  semanas: SemanaResumen[]
  clases: ClaseResumen[]
  mayores: AlumnoSaldo[]
  deudores: AlumnoSaldo[]
  atencion: {
    reportesPorRevisar: number
    salariosPorPagar: number
    entregasPendientes: number
    tarjetasSolicitadas: number
  }
}
