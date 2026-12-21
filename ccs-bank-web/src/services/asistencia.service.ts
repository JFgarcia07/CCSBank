import { http } from '@/lib/http'
import type { AsistenciaDelDia, EstadoAsistencia, ResultadoTarjetaAsistencia } from '@/types/asistencia'

export const asistenciaService = {
  async dia(gradoId: string, fecha?: string): Promise<AsistenciaDelDia> {
    const { data } = await http.get<AsistenciaDelDia>(`/asistencia/clases/${gradoId}`, { params: { fecha } })
    return data
  },

  /** estado null = quitar la marca. */
  async marcar(gradoId: string, alumnoId: string, fecha: string, estado: EstadoAsistencia | null): Promise<void> {
    await http.put(`/asistencia/clases/${gradoId}/alumnos/${alumnoId}`, { fecha, estado })
  },

  async conTarjeta(gradoId: string, uid: string): Promise<ResultadoTarjetaAsistencia> {
    const { data } = await http.post<ResultadoTarjetaAsistencia>(`/asistencia/clases/${gradoId}/tarjeta`, { uid })
    return data
  },
}
