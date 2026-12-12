import { http } from '@/lib/http'
import type { DatosUnidad, ResumenCierre, Unidad } from '@/types/unidades'

export const unidadesService = {
  async listar(): Promise<Unidad[]> {
    const { data } = await http.get<Unidad[]>('/unidades')
    return data
  },

  async guardar(anio: number, unidades: DatosUnidad[]): Promise<Unidad[]> {
    const { data } = await http.put<Unidad[]>('/unidades', { anio, unidades })
    return data
  },

  async vistaPreviaCierre(id: string): Promise<ResumenCierre> {
    const { data } = await http.get<ResumenCierre>(`/unidades/${id}/cierre`)
    return data
  },

  async cerrar(id: string): Promise<ResumenCierre> {
    const { data } = await http.post<ResumenCierre>(`/unidades/${id}/cierre`)
    return data
  },
}
